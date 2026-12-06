import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { COVERAGE, ROOT } from "./fixtures.js"

// The node tests' record of what ran (NODE_V8_COVERAGE, set by npm test).
const NODE_COVERAGE = `${ ROOT }coverage/node/`

// npm run test:browser runs this once the whole browser suite has passed, and fails if any part of shell.js ran in neither the
// node tests nor the browser tests. The node tests run every change from every layout; the browser tests run what works on
// a page. Chrome and node record which parts of a script ran in the same form (V8's block coverage), so the two add up.
checkCoverage()

function checkCoverage() {
	// what the node tests recorded of an older shell.js would mark the wrong characters of this one as run
	if( records( NODE_COVERAGE ).length && olderThanShell( NODE_COVERAGE ) ) return fail( "shell.js changed after npm test last ran, so the node tests' coverage is of an older shell.js. Run npm test, then npm run test:browser." )
	const runs = [ ...records( COVERAGE ), ...records( NODE_COVERAGE ).flatMap( record => record.result ) ].filter( run => run.url.endsWith( "/shell.js" ) )
	if( runs.length === 0 ) return fail( "No test loaded shell.js, so its coverage is unknown. Run npm test, then npm run test:browser." )
	const source = readFileSync( `${ ROOT }app/javascript/shell.js`, "utf8" )
	const ran = new Array( source.length ).fill( false )
	for( const run of runs ) {
		runIn( run, source.length ).forEach( ( did, index ) => ran[ index ] ||= did )
	}
	const lines = new Set()
	for( let index = 0; index < source.length; index++ ) {
		if( !ran[ index ] && source[ index ].trim() ) lines.add( source.slice( 0, index ).split( "\n" ).length )
	}
	if( lines.size ) return fail( `No test ran these lines of shell.js: ${ [ ...lines ].join( ", " ) }. Write a test that runs them, or remove them. (Run npm test before npm run test:browser: the two add up.)` )
	console.log( `Every part of shell.js ran in the tests (${ runs.length } runs of it).` )
}

function fail( message ) {
	console.error( message )
	process.exitCode = 1
}

function olderThanShell( folder ) {
	const changed = statSync( `${ ROOT }app/javascript/shell.js` ).mtimeMs
	return readdirSync( folder ).some( file => statSync( folder + file ).mtimeMs < changed )
}

function records( folder ) {
	return existsSync( folder ) ? readdirSync( folder ).flatMap( file => JSON.parse( readFileSync( folder + file, "utf8" ) ) ) : []
}

// Which characters of the script ran in one run. V8 lists each function's range, then the blocks inside it that ran a
// different number of times, inner after outer, so the last range to cover a character says whether it ran.
function runIn( run, length ) {
	const ran = new Array( length ).fill( false )
	for( const { ranges } of run.functions ) {
		for( const range of ranges ) ran.fill( range.count > 0, range.startOffset, range.endOffset )
	}
	return ran
}
