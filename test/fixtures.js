import { test as base, expect } from "@playwright/test"
import { fileURLToPath } from "node:url"
import { mkdirSync, writeFileSync } from "node:fs"

export const ROOT = fileURLToPath( new URL( "..", import.meta.url ) )
export const COVERAGE = `${ ROOT }test-results/coverage/`

// Every page in the browser tests serves the repository at http://shell.test/, without a server: a module script does not load
// from file://. Each test also records which parts of shell.js ran, and coverage.js adds them up when the whole suite has run.
export const test = base.extend( {
	page: async ( { page }, use, testInfo ) => {
		await page.route( "http://shell.test/**", route => route.fulfill( { path: ROOT + new URL( route.request().url() ).pathname } ) )
		page.shellCoverage = []
		await page.coverage.startJSCoverage()
		await use( page )
		const entries = [ ...page.shellCoverage, ...await page.coverage.stopJSCoverage() ].filter( entry => entry.url === "http://shell.test/app/javascript/shell.js" )
		mkdirSync( COVERAGE, { recursive: true } )
		writeFileSync( `${ COVERAGE }${ testInfo.testId }.json`, JSON.stringify( entries ) )
	},
} )

export { expect }

// Where each column starts and how wide it is, in CSS pixels.
export async function columns( page ) {
	return page.evaluate( () => Object.fromEntries( [ "menu", "main", "side", "more" ].map( id => {
		const box = document.getElementById( id )?.getBoundingClientRect()
		return [ id, box && { left: box.left, width: box.width } ]
	} ) ) )
}

export async function settle( page ) {
	await page.waitForTimeout( 400 )    // the layouts slide for 0.2s
}

export async function useLayout( page, layout ) {
	await page.evaluate( layout => document.getElementById( "shell" ).className = layout, layout )
	await settle( page )
}

// Opens the page again. Chrome forgets what ran in a page once it is gone, so what ran so far is put by first.
export async function reopen( page ) {
	page.shellCoverage.push( ...await page.coverage.stopJSCoverage() )
	await page.reload()
	await page.coverage.startJSCoverage()
}
