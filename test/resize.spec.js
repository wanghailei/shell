import { test, expect, columns, settle, useLayout, reopen } from "./fixtures.js"

// Dragging a column's edge: the menu's right edge, and side's and more's left edges. The window is 1728 × 1117.

test.beforeEach( async ( { page } ) => {
	await page.goto( "http://shell.test/example.html" )
} )

// Presses on the middle of a column's edge, moves the pointer by `by` pixels, and lets go.
async function drag( page, column, by ) {
	const edge = await page.locator( `#${ column } > .handle` ).boundingBox()
	const x = edge.x + edge.width / 2
	const y = edge.y + edge.height / 2
	await page.mouse.move( x, y )
	await page.mouse.down()
	await page.mouse.move( x + by, y, { steps: 5 } )
	await page.mouse.up()
}

test( "When side's edge is dragged, side takes the width the pointer gives it and main the rest, and the menu stays", async ( { page } ) => {
	await useLayout( page, "show-menu-main-side" )
	const before = await columns( page )
	await drag( page, "side", -100 )
	const after = await columns( page )
	expect( after.side.width ).toBeCloseTo( before.side.width + 100, 0 )
	expect( after.side.left ).toBeCloseTo( before.side.left - 100, 0 )
	expect( after.main.width ).toBeCloseTo( before.main.width - 100, 0 )
	expect( after.menu ).toEqual( before.menu )
} )

test( "When the menu's edge is dragged, the menu takes the width the pointer gives it and main the rest", async ( { page } ) => {
	await useLayout( page, "show-menu-main" )
	const before = await columns( page )
	await drag( page, "menu", 60 )
	const after = await columns( page )
	expect( after.menu.width ).toBeCloseTo( before.menu.width + 60, 0 )
	expect( after.main.left ).toBeCloseTo( before.main.left + 60, 0 )
	expect( after.main.width ).toBeCloseTo( before.main.width - 60, 0 )
} )

test( "When the edge between side and more is dragged, side and more trade width and the menu and main stay", async ( { page } ) => {
	await useLayout( page, "show-menu-main-side-more" )
	const before = await columns( page )
	await drag( page, "more", -50 )
	const after = await columns( page )
	expect( after.more.width ).toBeCloseTo( before.more.width + 50, 0 )
	expect( after.side.width ).toBeCloseTo( before.side.width - 50, 0 )
	expect( after.menu ).toEqual( before.menu )
	expect( after.main ).toEqual( before.main )
} )

test( "When an edge is dragged past a column's least width, the column stops at it", async ( { page } ) => {
	await useLayout( page, "show-menu-main-side-more" )
	await drag( page, "menu", -1000 )
	expect( ( await columns( page ) ).menu.width, "menu" ).toBeCloseTo( 160, 0 )

	await drag( page, "more", 1000 )
	expect( ( await columns( page ) ).more.width, "more" ).toBeCloseTo( 450, 0 )
	await drag( page, "more", -1000 )
	expect( ( await columns( page ) ).side.width, "side, beside more" ).toBeCloseTo( 450, 0 )

	await useLayout( page, "show-menu-main-side" )
	await drag( page, "side", 1000 )
	expect( ( await columns( page ) ).side.width, "side" ).toBeCloseTo( 450, 0 )
	await drag( page, "side", -2000 )
	expect( ( await columns( page ) ).main.width, "main" ).toBeCloseTo( 400, 0 )
} )

test( "While an edge is dragged, the columns follow the pointer at once, without sliding", async ( { page } ) => {
	await useLayout( page, "show-menu-main-side" )
	const before = await columns( page )
	const edge = await page.locator( "#side > .handle" ).boundingBox()
	await page.mouse.move( edge.x + edge.width / 2, edge.y + 100 )
	await page.mouse.down()
	await page.mouse.move( edge.x + edge.width / 2 - 80, edge.y + 100 )
	expect( await page.locator( "#shell" ).evaluate( shell => shell.getAnimations().length ) ).toBe( 0 )
	expect( ( await columns( page ) ).side.width ).toBeCloseTo( before.side.width + 80, 0 )
	await page.mouse.up()
} )

test( "When the page is opened again, the columns keep the widths they were dragged to", async ( { page } ) => {
	await useLayout( page, "show-menu-main-side-more" )
	await drag( page, "menu", 40 )
	await drag( page, "side", -30 )
	await drag( page, "more", -20 )
	const dragged = await columns( page )
	await reopen( page )
	await useLayout( page, "show-menu-main-side-more" )
	expect( await columns( page ) ).toEqual( dragged )
} )

test( "When an edge is double-clicked, its column returns to its own width, and stays so when the page is opened again", async ( { page } ) => {
	await useLayout( page, "show-menu-main-side-more" )
	const before = await columns( page )
	await drag( page, "menu", 40 )
	await drag( page, "side", -30 )
	await drag( page, "more", -20 )
	for( const column of [ "menu", "side", "more" ] ) await page.locator( `#${ column } > .handle` ).dblclick()
	await settle( page )
	expect( await columns( page ) ).toEqual( before )
	await reopen( page )
	await useLayout( page, "show-menu-main-side-more" )
	expect( await columns( page ) ).toEqual( before )
} )

test( "When the browser refuses to store anything, an edge still drags, and the width lasts only while the page is open", async ( { page } ) => {
	const errors = []
	page.on( "pageerror", error => errors.push( error.message ) )
	await page.addInitScript( () => Object.defineProperty( window, "localStorage", { get() { throw new DOMException( "Storage is refused here.", "SecurityError" ) } } ) )
	await reopen( page )
	await useLayout( page, "show-menu-main-side" )
	const before = await columns( page )
	await drag( page, "side", -100 )
	expect( ( await columns( page ) ).side.width ).toBeCloseTo( before.side.width + 100, 0 )
	await page.locator( "#side > .handle" ).dblclick()
	await reopen( page )
	await useLayout( page, "show-menu-main-side" )
	expect( await columns( page ) ).toEqual( before )
	expect( errors ).toEqual( [] )
} )

test( "When the pointer is over an edge, the edge takes the accent colour and no column moves", async ( { page } ) => {
	await useLayout( page, "show-menu-main-side-more" )
	const accent = await page.locator( "#shell" ).evaluate( shell => getComputedStyle( shell ).getPropertyValue( "--shell-accent" ) )
	const colour = await page.evaluate( accent => {
		const probe = document.createElement( "i" )
		probe.style.color = accent
		document.body.append( probe )
		const colour = getComputedStyle( probe ).color
		probe.remove()
		return colour
	}, accent )
	for( const [ column, border ] of [ [ "menu", "borderRightColor" ], [ "side", "borderLeftColor" ], [ "more", "borderLeftColor" ] ] ) {
		const before = await columns( page )
		await page.locator( `#${ column } > .handle` ).hover()
		expect( await page.locator( `#${ column }` ).evaluate( ( column, border ) => getComputedStyle( column )[ border ], border ), column ).toBe( colour )
		expect( await columns( page ), column ).toEqual( before )
	}
} )

test( "When the shell is disconnected, its edges are gone, and connecting it again gives each column one edge", async ( { page } ) => {
	const handles = () => page.evaluate( () => [ "menu", "main", "side", "more" ].map( id => document.querySelectorAll( `#${ id } > .handle` ).length ) )
	expect( await handles() ).toEqual( [ 1, 0, 1, 1 ] )
	await page.evaluate( async () => {
		const shell = await import( "shell" )
		shell.disconnect( document.getElementById( "shell" ) )
	} )
	expect( await handles() ).toEqual( [ 0, 0, 0, 0 ] )
	await page.evaluate( async () => {
		const shell = await import( "shell" )
		shell.disconnect( document.getElementById( "shell" ) )
		shell.connect( document.getElementById( "shell" ) )
		shell.connect( document.getElementById( "shell" ) )
	} )
	expect( await handles() ).toEqual( [ 1, 0, 1, 1 ] )
	await useLayout( page, "show-menu-main-side" )
	const before = await columns( page )
	await drag( page, "side", -100 )
	expect( ( await columns( page ) ).side.width ).toBeCloseTo( before.side.width + 100, 0 )
} )
