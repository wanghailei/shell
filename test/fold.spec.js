import { test, expect, columns, settle, useLayout, reopen } from "./fixtures.js"

// Columns fold away when the window has too little room for them, and come back when it has room again. The columns that
// show must fit at their least widths: the menu at its width, main at --shell-main-min-width (400px), side and more at theirs
// (450px). Where they do not, the menu folds first, then main, then side; the column opened last never folds.
// A 13-inch MacBook Air's window is 1280px wide, a 15-inch one's 1470px, a 14-inch MacBook Pro's 1512px.

test.beforeEach( async ( { page } ) => {
	await page.goto( "http://shell.test/example.html" )
} )

async function useWindow( page, width ) {
	await page.setViewportSize( { width, height: 860 } )
	await settle( page )
}

async function folds( page ) {
	return page.locator( "#shell" ).evaluate( shell => [ ...shell.classList ].filter( name => name.startsWith( "fold-" ) ) )
}

async function press( page, column, name ) {
	await page.locator( `#${ column }` ).getByRole( "button", { name, exact: true } ).click()
	await settle( page )
}

test( "When more opens in a window 1280px wide, the menu and main fold away and side and more share the window, and when more closes, they come back", async ( { page } ) => {
	await useWindow( page, 1280 )
	await press( page, "main", "showMore" )
	expect( await folds( page ) ).toEqual( [ "fold-menu", "fold-main" ] )
	let shown = await columns( page )
	expect( shown.menu.width ).toBeLessThanOrEqual( 1 )
	expect( shown.main.width ).toBeLessThanOrEqual( 1 )
	expect( shown.side.width + shown.more.width ).toBeCloseTo( 1278, 0 )
	expect( shown.side.width, "side and more share the window evenly" ).toBeCloseTo( shown.more.width, 0 )
	await expect( page.locator( "#side > .handle" ), "side's edge, against nothing" ).toBeHidden()

	await page.locator( "#more" ).getByTitle( "Close more" ).click()
	await settle( page )
	expect( await folds( page ) ).toEqual( [] )
	shown = await columns( page )
	expect( shown.menu.width ).toBeCloseTo( 240, 0 )
	expect( shown.main.width ).toBeGreaterThanOrEqual( 400 )
	expect( shown.side.width ).toBeGreaterThanOrEqual( 450 )
} )

test( "When more opens in a window 1512px wide, only the menu folds away", async ( { page } ) => {
	await useWindow( page, 1512 )
	await press( page, "main", "showMore" )
	expect( await folds( page ) ).toEqual( [ "fold-menu" ] )
	const shown = await columns( page )
	expect( shown.main.width ).toBeGreaterThanOrEqual( 400 )
	expect( shown.main.width + shown.side.width + shown.more.width ).toBeCloseTo( 1510, 0 )
} )

test( "When side opens beside a main that needs 640px, the menu folds away in a window 1280px wide, and stays in one 1470px wide", async ( { page } ) => {
	await page.evaluate( () => document.documentElement.style.setProperty( "--shell-main-min-width", "640px" ) )
	await useWindow( page, 1280 )
	await press( page, "main", "showSide" )
	expect( await folds( page ) ).toEqual( [ "fold-menu" ] )
	expect( ( await columns( page ) ).main.width ).toBeGreaterThanOrEqual( 640 )

	await useWindow( page, 1470 )
	expect( await folds( page ) ).toEqual( [] )
	const shown = await columns( page )
	expect( shown.menu.width ).toBeCloseTo( 240, 0 )
	expect( shown.main.width ).toBeGreaterThanOrEqual( 640 )
} )

test( "When the window narrows, columns fold away, and when it widens again, they come back", async ( { page } ) => {
	await useWindow( page, 1600 )
	await useLayout( page, "show-menu-main-side-more" )
	expect( await folds( page ) ).toEqual( [] )
	await useWindow( page, 1280 )
	expect( await folds( page ) ).toEqual( [ "fold-menu", "fold-main" ] )
	await useWindow( page, 1000 )
	expect( await folds( page ), "side and more fit at 900px" ).toEqual( [ "fold-menu", "fold-main" ] )
	await useWindow( page, 800 )
	expect( await folds( page ) ).toEqual( [ "fold-menu", "fold-main", "fold-side" ] )
	expect( ( await columns( page ) ).more.width ).toBeCloseTo( 798, 0 )
	await useWindow( page, 1600 )
	expect( await folds( page ) ).toEqual( [] )
} )

test( "When the menu button is pressed while the menu is folded, the menu shows and main folds in its place, and when the menu hides, main comes back", async ( { page } ) => {
	await page.evaluate( () => document.documentElement.style.setProperty( "--shell-main-min-width", "640px" ) )
	await useWindow( page, 1280 )
	await press( page, "main", "showSide" )
	expect( await folds( page ) ).toEqual( [ "fold-menu" ] )
	await page.locator( "#main .head" ).getByTitle( "Show or hide the menu" ).click()
	await settle( page )
	expect( await folds( page ) ).toEqual( [ "fold-main" ] )
	let shown = await columns( page )
	expect( shown.menu.width ).toBeCloseTo( 240, 0 )
	expect( shown.main.width ).toBeLessThanOrEqual( 1 )

	await page.evaluate( async () => ( await import( "shell" ) ).toggleMenu( document.getElementById( "shell" ) ) )
	await settle( page )
	expect( await folds( page ) ).toEqual( [] )
	shown = await columns( page )
	expect( shown.menu.width ).toBeLessThanOrEqual( 1 )
	expect( shown.main.width ).toBeGreaterThanOrEqual( 640 )
} )

// The menu just opened is the column opened last, so it does not fold: main folds in its place.
test( "When the menu is opened with side and more open, it shows at the first press and main folds in its place, in windows 1280px and 1512px wide", async ( { page } ) => {
	const toggleMenu = () => page.evaluate( async () => ( await import( "shell" ) ).toggleMenu( document.getElementById( "shell" ) ) )
	for( const width of [ 1280, 1512 ] ) {
		await useWindow( page, width )
		await useLayout( page, "show-main-side-more" )
		await toggleMenu()
		await settle( page )
		expect( await folds( page ), `${ width }` ).toEqual( [ "fold-main" ] )
		const shown = await columns( page )
		expect( shown.menu.width, `${ width }` ).toBeCloseTo( 240, 0 )
		expect( shown.side.width, `${ width }` ).toBeGreaterThanOrEqual( 450 )
		expect( shown.more.width, `${ width }` ).toBeGreaterThanOrEqual( 450 )
	}
} )

test( "When the menu is opened beside side in a window too narrow for both at their widths, side takes the room the menu leaves", async ( { page } ) => {
	await useWindow( page, 600 )
	await useLayout( page, "show-main-side" )
	await page.evaluate( async () => ( await import( "shell" ) ).toggleMenu( document.getElementById( "shell" ) ) )
	await settle( page )
	expect( await folds( page ) ).toEqual( [ "fold-main" ] )
	const shown = await columns( page )
	expect( shown.menu.width ).toBeCloseTo( 240, 0 )
	expect( shown.side.left + shown.side.width ).toBeLessThanOrEqual( 599 )
} )

// A width dragged on a wide monitor is kept, and a later page may open in a narrow window.
test( "When main is folded, side keeps its least width beside a more dragged wide", async ( { page } ) => {
	await page.addInitScript( () => localStorage.setItem( "shell-widths", JSON.stringify( { more: 1200 } ) ) )
	await reopen( page )
	await useWindow( page, 1280 )
	await press( page, "main", "showMore" )
	expect( await folds( page ) ).toEqual( [ "fold-menu", "fold-main" ] )
	const shown = await columns( page )
	expect( shown.side.width ).toBeGreaterThanOrEqual( 450 )
	expect( shown.side.width + shown.more.width ).toBeCloseTo( 1278, 0 )
} )

test( "A folded column is hidden from the keyboard, as a column the layout hides is", async ( { page } ) => {
	await useWindow( page, 1280 )
	await press( page, "main", "showMore" )
	const reached = new Set()
	for( let press = 0; press < 30; press++ ) {
		await page.keyboard.press( "Tab" )
		reached.add( await page.evaluate( () => document.activeElement.closest( "#menu, #main, #side, #more" )?.id ?? "none" ) )
	}
	expect( [ ...reached ].filter( id => id !== "none" ).sort() ).toEqual( [ "more", "side" ] )
} )

test( "When the window narrows, a column folds away by sliding", async ( { page } ) => {
	await useWindow( page, 1600 )
	await useLayout( page, "show-menu-main-side-more" )
	// what slides on #shell in the frame after a column folds
	await page.evaluate( () => {
		const shell = document.getElementById( "shell" )
		window.sliding = new Promise( resolve => new MutationObserver( ( records, observer ) => {
			observer.disconnect()
			requestAnimationFrame( () => resolve( shell.getAnimations().map( animation => animation.transitionProperty ) ) )
		} ).observe( shell, { attributeFilter: [ "class" ] } ) )
	} )
	await page.setViewportSize( { width: 1280, height: 860 } )
	expect( await page.evaluate( () => window.sliding ) ).toEqual( [ "grid-template-columns" ] )
} )

test( "A drag while the menu is folded leaves the menu's width as it was", async ( { page } ) => {
	await useWindow( page, 1512 )
	await press( page, "main", "showMore" )
	expect( await folds( page ) ).toEqual( [ "fold-menu" ] )
	const edge = await page.locator( "#more > .handle" ).boundingBox()
	await page.mouse.move( edge.x + edge.width / 2, edge.y + 100 )
	await page.mouse.down()
	await page.mouse.move( edge.x + edge.width / 2 - 20, edge.y + 100, { steps: 5 } )
	await page.mouse.up()
	await useWindow( page, 1728 )
	expect( await folds( page ) ).toEqual( [] )
	expect( ( await columns( page ) ).menu.width ).toBeCloseTo( 240, 0 )
} )

test( "When the shell is disconnected, no column stays folded", async ( { page } ) => {
	await useWindow( page, 1280 )
	await press( page, "main", "showMore" )
	expect( await folds( page ) ).toEqual( [ "fold-menu", "fold-main" ] )
	await page.evaluate( async () => ( await import( "shell" ) ).disconnect( document.getElementById( "shell" ) ) )
	expect( await folds( page ) ).toEqual( [] )
} )
