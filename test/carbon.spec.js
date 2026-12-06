import { test, expect } from "./fixtures.js"
import { existsSync, statSync } from "node:fs"
import { ROOT } from "./fixtures.js"

// Carbon's own elements inside the shell, and the buttons Shell draws in Carbon's place. The page loads Carbon's web components
// from node_modules as an app's importmap would, gives them the process.env their feature flags read, as a bundler would, and
// sets the field tokens of Carbon's white theme, as Space's page does: its fields are grey, the colour of Shell's background.

const CARBON = [ "text-input", "password-input", "search", "dropdown", "combo-box", "multi-select", "select", "textarea", "number-input", "icon-button" ]

const IMPORTS = {
	"lit": "/node_modules/lit/index.js",
	"lit/": "/node_modules/lit/",
	"lit-html": "/node_modules/lit-html/lit-html.js",
	"lit-html/": "/node_modules/lit-html/",
	"lit-element/": "/node_modules/lit-element/",
	"@lit/reactive-element": "/node_modules/@lit/reactive-element/reactive-element.js",
	"@lit/reactive-element/": "/node_modules/@lit/reactive-element/",
	"@lit/context": "/node_modules/@lit/context/index.js",
	"@carbon/web-components/": "/node_modules/@carbon/web-components/",
	"@carbon/icons/": "/node_modules/@carbon/icons/",
	"@carbon/icon-helpers": "/node_modules/@carbon/icon-helpers/es/index.js",
	"@carbon/layout": "/node_modules/@carbon/layout/es/index.js",
	"@carbon/motion": "/node_modules/@carbon/motion/es/index.js",
	"@carbon/utilities": "/node_modules/@carbon/utilities/es/index.js",
	"@carbon/utilities/": "/node_modules/@carbon/utilities/",
	"@carbon/feature-flags": "/node_modules/@carbon/feature-flags/es/index.js",
	"@floating-ui/dom": "/node_modules/@floating-ui/dom/dist/floating-ui.dom.mjs",
	"@floating-ui/core": "/node_modules/@floating-ui/core/dist/floating-ui.core.mjs",
	"@floating-ui/utils": "/node_modules/@floating-ui/utils/dist/floating-ui.utils.mjs",
	"@floating-ui/utils/dom": "/node_modules/@floating-ui/utils/dist/floating-ui.utils.dom.mjs",
	"@internationalized/number": "/node_modules/@internationalized/number/dist/index.mjs",
	"lodash-es/": "/node_modules/lodash-es/",
}

const ICON = "<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M17 15V8h-2v7H8v2h7v7h2v-7h7v-2z\"/></svg>"

const PAGE = `<!DOCTYPE html>
<html style="color-scheme: light">
<head>
	<link rel="stylesheet" href="/app/assets/stylesheets/shell.css">
	<style>:root { --cds-field: #f4f4f4; --cds-field-01: #f4f4f4; --cds-field-02: #ffffff; --cds-border-strong: #8d8d8d; --cds-border-strong-01: #8d8d8d; }</style>
	<script>window.process = { env: {} }</script>
	<script type="importmap">${ JSON.stringify( { imports: IMPORTS } ) }</script>
	<script type="module">${ CARBON.map( name => `import "@carbon/web-components/es/components/${ name }/index.js"` ).join( "\n" ) }</script>
</head>
<body>
	<div id="shell" class="show-main">
		<main id="main">
			<div class="head">
				<span></span><span class="title">Stores</span>
				<div class="view-switch">
					<button class="icon-button" aria-pressed="true" title="Pictures">${ ICON }</button>
					<button class="icon-button" aria-pressed="false" title="Rows">${ ICON }</button>
				</div>
				<cds-icon-button kind="ghost" size="lg">${ ICON.replace( "<svg", "<svg slot=\"icon\"" ) }<span slot="tooltip-content">Share</span></cds-icon-button>
				<a class="icon-button icon-button--primary" href="#new" title="New store">${ ICON }</a>
			</div>
			<div class="neck"></div>
			<div class="body">
				<cds-text-input label="Name"></cds-text-input>
				<cds-password-input label="Password"></cds-password-input>
				<cds-search label-text="Search stores"></cds-search>
				<cds-dropdown title-text="Brand" label="All brands"><cds-dropdown-item value="a">A</cds-dropdown-item></cds-dropdown>
				<cds-combo-box title-text="City" label="Any city"><cds-combo-box-item value="a">A</cds-combo-box-item></cds-combo-box>
				<cds-multi-select title-text="Tags" label="Any tag"><cds-multi-select-item value="a">A</cds-multi-select-item></cds-multi-select>
				<cds-select label-text="Size"><cds-select-item value="a">A</cds-select-item></cds-select>
				<cds-textarea label="Note"></cds-textarea>
				<cds-number-input label="Count" value="1"></cds-number-input>
			</div>
			<div class="foot"></div>
		</main>
	</div>
</body>
</html>`

test.beforeEach( async ( { page } ) => {
	// A module named without its ending, as some of Carbon's are, is found as Node would find it.
	await page.route( "http://shell.test/node_modules/**", route => {
		const path = ROOT + new URL( route.request().url() ).pathname.slice( 1 )
		const found = [ path, `${ path }.js`, `${ path }/index.js` ].find( candidate => existsSync( candidate ) && statSync( candidate ).isFile() )
		return found ? route.fulfill( { path: found, contentType: "text/javascript" } ) : route.fulfill( { status: 404 } )
	} )
	await page.route( "http://shell.test/carbon.html", route => route.fulfill( { contentType: "text/html", body: PAGE } ) )
	await page.goto( "http://shell.test/carbon.html" )
	await page.evaluate( async names => Promise.all( names.map( name => customElements.whenDefined( `cds-${ name }` ) ) ), CARBON )
	await page.waitForTimeout( 300 )
} )

// What a field draws: the background of each part of it that shows, and each line under a part that shows, in every shadow
// root inside it.
async function drawn( page, name ) {
	return page.locator( `cds-${ name }` ).evaluate( field => {
		const visible = color => color !== "rgba(0, 0, 0, 0)" && color !== "transparent"
		const backgrounds = new Set()
		const lines = []
		const walk = root => {
			for( const element of root.querySelectorAll( "*" ) ) {
				if( element.shadowRoot ) walk( element.shadowRoot )
				if( !element.getClientRects().length ) continue
				const style = getComputedStyle( element )
				if( visible( style.backgroundColor ) ) backgrounds.add( style.backgroundColor )
				if( parseFloat( style.borderBottomWidth ) > 0 && style.borderBottomStyle !== "none" && visible( style.borderBottomColor ) ) lines.push( `${ element.className || element.localName }: ${ style.borderBottomWidth } ${ style.borderBottomColor }` )
			}
		}
		walk( field.shadowRoot )
		return { backgrounds: [ ...backgrounds ], lines }
	} )
}

test( "a Carbon field is white on Shell's grey, as Carbon's g10 theme draws it, and has no line under it", async ( { page } ) => {
	for( const name of [ "text-input", "password-input", "search", "dropdown", "combo-box", "multi-select", "select", "textarea", "number-input" ] ) {
		const field = await drawn( page, name )
		expect( field.backgrounds, `${ name }'s backgrounds` ).toContain( "rgb(255, 255, 255)" )
		expect( field.backgrounds, `${ name }'s backgrounds` ).not.toContain( "rgb(244, 244, 244)" )
		expect( field.lines, `${ name }'s lines` ).toEqual( [] )
	}
} )

test( "Carbon's icon button fills a 40px cell, as Shell's own does, even one Carbon draws 48px square", async ( { page } ) => {
	const sizes = await page.locator( "cds-icon-button" ).evaluate( button => [ button, button.shadowRoot.querySelector( "[part~=\"button\"]" ) ].map( element => {
		const box = element.getBoundingClientRect()
		return [ box.width, box.height ]
	} ) )
	expect( sizes ).toEqual( [ [ 40, 40 ], [ 40, 40 ] ] )
} )

test( "the primary icon button is 40px square in Carbon's primary blue, a link as a button", async ( { page } ) => {
	const primary = page.locator( ".icon-button--primary" )
	const box = await primary.boundingBox()
	expect( [ box.width, box.height ] ).toEqual( [ 40, 40 ] )
	expect( await primary.evaluate( link => getComputedStyle( link ).backgroundColor ) ).toBe( "rgb(15, 98, 254)" )
	expect( await primary.evaluate( link => getComputedStyle( link ).color ) ).toBe( "rgb(255, 255, 255)" )
} )

test( "a view switch is two 40px icon buttons side by side, and the view showing is the pressed one", async ( { page } ) => {
	const [ pictures, rows ] = await page.locator( ".view-switch > .icon-button" ).evaluateAll( buttons => buttons.map( button => {
		const box = button.getBoundingClientRect()
		return { left: box.left, top: box.top, width: box.width, height: box.height, background: getComputedStyle( button ).backgroundColor }
	} ) )
	expect( [ pictures.width, pictures.height, rows.width, rows.height ] ).toEqual( [ 40, 40, 40, 40 ] )
	expect( rows.left - pictures.left ).toBe( 40 )
	expect( rows.top ).toBe( pictures.top )
	expect( pictures.background ).not.toBe( "rgba(0, 0, 0, 0)" )
	expect( rows.background ).toBe( "rgba(0, 0, 0, 0)" )
	// the switch takes two cells: Carbon's button and the primary one follow it, a cell each
	const after = await page.locator( "cds-icon-button" ).boundingBox()
	expect( after.x - rows.left ).toBe( 40 )
} )
