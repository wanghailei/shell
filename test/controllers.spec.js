import { test, expect, settle } from "./fixtures.js"

// Shell's Stimulus controllers on a page wired as a Rails app's would be: an importmap pins "shell", each controller under
// "shell/controllers/" and Stimulus, and the page registers each controller under its file's name, as stimulus-loading does. Side's body is a stand-in for Turbo's frame: it loads a page when its src
// changes or it is reloaded, and says so with turbo:frame-load, as Turbo's does.

const ICON = "<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M4 6h24v2H4z\"/></svg>"

const PAGE = `<!DOCTYPE html>
<html style="color-scheme: light">
<head>
	<link rel="stylesheet" href="/app/assets/stylesheets/shell.css">
	<script type="importmap">{ "imports": {
		"shell": "/app/javascript/shell.js",
		"shell/controllers/": "/app/javascript/shell/controllers/",
		"@hotwired/stimulus": "/node_modules/@hotwired/stimulus/dist/stimulus.js"
	} }</script>
	<script type="module">
		customElements.define( "turbo-frame", class extends HTMLElement {
			static observedAttributes = [ "src" ]
			attributeChangedCallback() { this.reload() }
			get src() { return this.getAttribute( "src" ) }
			set src( value ) { this.setAttribute( "src", value ) }
			reload() {
				window.loads = ( window.loads ?? 0 ) + 1
				queueMicrotask( () => this.dispatchEvent( new CustomEvent( "turbo:frame-load", { bubbles: true } ) ) )
			}
		} )
		import { Application } from "@hotwired/stimulus"
		import ShellController from "shell/controllers/shell_controller.js"
		import ColumnController from "shell/controllers/column_controller.js"
		import CarbonController from "shell/controllers/carbon_controller.js"
		window.application = Application.start()
		window.application.register( "shell", ShellController )
		window.application.register( "column", ColumnController )
		window.application.register( "carbon", CarbonController )
	</script>
</head>
<body>
	<div id="shell" class="show-menu-main" data-controller="shell carbon">
		<nav id="menu"><div class="head"></div><div class="neck"></div><div class="body"></div><div class="foot"></div></nav>
		<main id="main">
			<div class="head">
				<button class="icon-button" data-action="shell#toggleMenu" title="Menu">${ ICON }</button>
				<span class="title">Main</span>
				<button class="icon-button" data-action="shell#showSide" title="Side">${ ICON }</button>
				<button class="icon-button" data-action="shell#showMore" title="More">${ ICON }</button>
			</div>
			<div class="neck"></div><div class="body"></div><div class="foot"></div>
		</main>
		<aside id="side" data-controller="column">
			<div class="head">
				<button class="icon-button" data-column-target="back" data-action="column#back" title="Back">${ ICON }</button>
				<button class="icon-button" data-column-target="forward" data-action="column#forward" title="Forward">${ ICON }</button>
				<span class="title" data-column-target="title"></span>
				<button class="icon-button" data-action="shell#hideSide" title="Close side">${ ICON }</button>
			</div>
			<div class="neck"><span></span><span data-column-target="neck"></span></div>
			<div class="body"><turbo-frame id="side_body_frame" data-column-target="frame" data-action="turbo:frame-load->column#load"></turbo-frame></div>
			<div class="foot"><span></span><span data-column-target="foot"></span></div>
		</aside>
		<aside id="more">
			<div class="head"><span></span><span class="title">More</span><button class="icon-button" data-action="shell#hideMore" title="Close more">${ ICON }</button></div>
			<div class="neck"></div><div class="body"></div><div class="foot"></div>
		</aside>
	</div>
</body>
</html>`

test.beforeEach( async ( { page } ) => {
	await page.route( "http://shell.test/controllers.html", route => route.fulfill( { contentType: "text/html", body: PAGE } ) )
	await page.goto( "http://shell.test/controllers.html" )
	await page.waitForFunction( () => window.application?.controllers.length === 3 )
} )

const layout = page => page.locator( "#shell" ).evaluate( shell => [ ...shell.classList ].find( name => name.startsWith( "show-" ) ) )

test( "the shell controller's actions change the layout, as shell.js's functions do", async ( { page } ) => {
	await page.getByTitle( "Side", { exact: true } ).click()
	expect( await layout( page ) ).toBe( "show-menu-main-side" )
	await page.getByTitle( "More", { exact: true } ).click()
	expect( await layout( page ) ).toBe( "show-menu-main-side-more" )
	await page.getByTitle( "Close more" ).click()
	expect( await layout( page ) ).toBe( "show-menu-main-side" )
	await page.getByTitle( "Menu", { exact: true } ).click()
	expect( await layout( page ) ).toBe( "show-main-side" )
	await page.getByTitle( "Close side" ).click()
	expect( await layout( page ) ).toBe( "show-main" )
} )

test( "the shell controller connects Shell while #shell is on the page, and disconnects it when it goes", async ( { page } ) => {
	await expect( page.locator( "#menu > .handle" ) ).toHaveCount( 1 )
	await page.locator( "#shell" ).evaluate( shell => shell.removeAttribute( "data-controller" ) )
	await expect( page.locator( "#menu > .handle" ) ).toHaveCount( 0 )
} )

test( "a column goes back and forward over the pages its frame has shown, each once", async ( { page } ) => {
	await page.getByTitle( "Side", { exact: true } ).click()
	await settle( page )
	const back = page.getByTitle( "Back" )
	const forward = page.getByTitle( "Forward" )
	const frame = page.locator( "turbo-frame" )
	const visit = address => frame.evaluate( ( frame, address ) => frame.src = address, address )
	await visit( "/stores/1" )
	await expect( back ).toBeDisabled()
	await visit( "/stores/2" )
	await visit( "/stores/2" )
	await expect( back ).toBeEnabled()
	await expect( forward ).toBeDisabled()
	await back.click()
	await expect.poll( () => frame.getAttribute( "src" ) ).toBe( "http://shell.test/stores/1" )
	await expect( back ).toBeDisabled()
	await expect( forward ).toBeEnabled()
	await forward.click()
	await expect.poll( () => frame.getAttribute( "src" ) ).toBe( "http://shell.test/stores/2" )
	await expect( forward ).toBeDisabled()
} )

test( "a column's head holds back and forward side by side in its first two cells, then the title", async ( { page } ) => {
	await page.getByTitle( "Side", { exact: true } ).click()
	await settle( page )
	const left = selector => page.locator( selector ).evaluate( element => element.getBoundingClientRect().left )
	const head = await left( "#side .head" )
	expect( await left( "#side [title=Back]" ) - head ).toBe( 0 )
	expect( await left( "#side [title=Forward]" ) - head ).toBe( 40 )
	expect( await left( "#side .title" ) - head ).toBe( 80 )
} )

test( "a column's head without its forward button keeps every head's cells, the title wide after the first", async ( { page } ) => {
	await page.getByTitle( "Side", { exact: true } ).click()
	await settle( page )
	await page.locator( "#side [title=Forward]" ).evaluate( element => element.remove() )
	const width = await page.locator( "#side .title" ).evaluate( element => element.getBoundingClientRect().width )
	expect( width ).toBeGreaterThan( 40 )
} )

test( "a column shows in its head, neck and foot what a page in its body gives for them, and empties what it does not", async ( { page } ) => {
	await page.getByTitle( "Side", { exact: true } ).click()
	await settle( page )
	const frame = page.locator( "turbo-frame" )
	await frame.evaluate( frame => {
		frame.innerHTML = "<template data-column-target=\"givenTitle\">Store 1</template><template data-column-target=\"givenNeck\"><button>Edit</button></template>"
		frame.src = "/stores/1"
	} )
	await expect( page.locator( "#side .title" ) ).toHaveText( "Store 1" )
	await expect( page.locator( "#side .neck button" ) ).toHaveText( "Edit" )
	await frame.evaluate( frame => {
		frame.innerHTML = ""
		frame.src = "/stores/2"
	} )
	await expect( page.locator( "#side .title" ) ).toHaveText( "" )
	await expect( page.locator( "#side .neck button" ) ).toHaveCount( 0 )
	await frame.evaluate( frame => frame.insertAdjacentHTML( "beforeend", "<span data-column-target=\"givenAddress\" data-url=\"/stores/3\"></span>" ) )
	await page.getByTitle( "Back" ).click()
	await expect.poll( () => frame.getAttribute( "src" ) ).toBe( "/stores/2" )
	await expect( page.getByTitle( "Forward" ), "the address the stream gave is the step after" ).toBeEnabled()
} )

test( "the carbon controller says ready only once every Carbon element in it is defined, and an older scan never says it", async ( { page } ) => {
	const shell = page.locator( "#shell" )
	await expect( shell ).toHaveAttribute( "data-carbon", "ready" )
	await page.locator( "#main .body" ).evaluate( body => body.innerHTML = "<cds-first></cds-first>" )
	await expect( shell ).toHaveAttribute( "data-carbon", "pending" )
	// a newer scan waits for both; the older, which waits for the first alone, finishes first and must not say ready
	await page.locator( "#main .body" ).evaluate( body => body.insertAdjacentHTML( "beforeend", "<cds-second></cds-second>" ) )
	await page.evaluate( () => customElements.define( "cds-first", class extends HTMLElement {} ) )
	await page.waitForTimeout( 100 )
	await expect( shell ).toHaveAttribute( "data-carbon", "pending" )
	await page.evaluate( () => customElements.define( "cds-second", class extends HTMLElement {} ) )
	await expect( shell ).toHaveAttribute( "data-carbon", "ready" )
} )
