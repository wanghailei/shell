// Shell 0.10.2 · github.com/wanghailei/shell
//
// The five ways Shell's layout changes. Each takes the #shell element and swaps its layout class for the next one;
// shell.css does the rest. Any other classes on #shell are left where they are.
// connect gives the menu, side and more an edge to drag, and folds columns away while the window is too narrow for them;
// disconnect takes the edges away and unfolds the columns.
//
//   import * as shell from "shell"
//   shell.connect( document.getElementById( "shell" ) )
//   shell.showSide( document.getElementById( "shell" ) )

// The six layouts, named by the columns they show. Side always shows with more, so there is no "show-main-more".
const LAYOUTS = [ "show-main", "show-menu-main", "show-main-side", "show-menu-main-side", "show-main-side-more", "show-menu-main-side-more" ]

// Shows the menu if it is hidden or folded away, hides it if it shows; side and more stay as they are. The menu it shows is
// the column opened last, so on a connected shell it does not fold: the next column folds in its place.
export function toggleMenu( shell ) {
	const folds = connections.get( shell )?.folds
	if( !folds?.folded( "menu" ) ) change( shell, columns => ( { ...columns, menu: !columns.menu } ) )
	if( columnsShownBy( layoutOf( shell ) ).menu ) folds?.keepMenu()
}

// Shows side, and closes more: a new side record makes the more beside it stale.
export function showSide( shell ) {
	change( shell, columns => ( { ...columns, side: true, more: false } ) )
}

// Hides side, and more with it.
export function hideSide( shell ) {
	change( shell, columns => ( { ...columns, side: false, more: false } ) )
}

// Shows more, opening side with it.
export function showMore( shell ) {
	change( shell, columns => ( { ...columns, side: true, more: true } ) )
}

// Hides more and keeps side.
export function hideMore( shell ) {
	change( shell, columns => ( { ...columns, more: false } ) )
}

function change( shell, next ) {
	const layout = layoutOf( shell )
	shell.classList.replace( layout, layoutShowing( next( columnsShownBy( layout ) ) ) )
}

function layoutOf( shell ) {
	const layout = LAYOUTS.find( name => shell.classList.contains( name ) )
	if( !layout ) throw new Error( `#shell has no layout class (it has "${ shell.className }"); give it one of: ${ LAYOUTS.join( ", " ) }` )
	return layout
}

// "show-menu-main-side" → { menu: true, side: true, more: false }
function columnsShownBy( layout ) {
	const columns = layout.split( "-" )
	return { menu: columns.includes( "menu" ), side: columns.includes( "side" ), more: columns.includes( "more" ) }
}

// { menu: true, side: true, more: false } → "show-menu-main-side"
function layoutShowing( { menu, side, more } ) {
	return [ "show", menu && "menu", "main", side && "side", more && "more" ].filter( Boolean ).join( "-" )
}

// ---- Dragging a column's edge ----------------------------------------------------------------------------------------------
//
// connect( shell ) puts a handle on each edge a pointer may drag: the menu's right edge, and side's and more's left edges.
// Dragging one sets the width of the column it belongs to, as the custom property shell.css reads (--shell-menu-width,
// --shell-side-width, --shell-more-width), on #shell; main, the one column with no width of its own, takes what the others
// leave, and the others hold theirs. The edge between side and more trades width between the two. The pointer drags no column
// below its least width, and main below its own. The widths are kept in the browser's storage, so the next page opens with
// them; a double-click on an edge forgets the widths it sets, and the columns return to their own.
//
// The objects, before their classes (CODING 2.2):
// - An Edge knows its column, and what a move of the pointer by so many pixels does to which widths. The three edges differ
//   only in that, so each is a subclass, and Edge.for chooses by the column.
// - A Drag knows where the pointer started and the Room the columns had then, and asks its Edge for the widths each move gives.
// - A Room is the columns' widths and their least widths, measured once as a drag starts, so the drag works from fixed numbers.
// - Widths owns the custom properties on #shell and the copy kept in the Store, the browser's storage where it allows it.

const COLUMNS = [ "menu", "main", "side", "more" ]
const MENU_LEAST_WIDTH = 160    // the menu's icon cell and a few characters of title
const STORAGE_KEY = "shell-widths"
const connections = new WeakMap()

// Gives the menu, side and more each a handle on its edge, and the widths kept from the last page, and folds away the columns
// the window has no room for. Connecting twice does nothing more.
export function connect( shell ) {
	if( connections.has( shell ) ) return
	const connection = new Connection( shell )
	connection.open()
	connections.set( shell, connection )
}

// Takes the handles away again, and unfolds the columns, as a Stimulus controller does when Turbo replaces the page.
export function disconnect( shell ) {
	connections.get( shell )?.close()
	connections.delete( shell )
}

// What connect gives one #shell: its edges and its folds.
class Connection {
	constructor( shell ) {
		this.widths = new Widths( shell, new Store() )
		this.edges = [ "menu", "side", "more" ].map( name => shell.querySelector( `#${ name }` ) ).filter( Boolean ).map( column => Edge.for( column, this.widths ) )
		this.folds = new Folds( shell )
	}

	open() {
		this.widths.restore()
		this.edges.forEach( edge => edge.attach() )
		this.folds.watch()
	}

	close() {
		this.edges.forEach( edge => edge.detach() )
		this.folds.unwatch()
	}
}

class Edge {
	static for( column, widths ) {
		const kind = { menu: MenuEdge, side: SideEdge, more: MoreEdge }[ column.id ]
		return new kind( column, widths )
	}

	constructor( column, widths ) {
		this.column = column
		this.widths = widths
		this.handle = document.createElement( "div" )
		this.handle.className = "handle"
		this.handle.setAttribute( "aria-hidden", "true" )     // a pointer's alone: the keyboard has nothing to do with it
		this.drag = null
		this.handle.addEventListener( "pointerdown", event => this.grab( event ) )
		this.handle.addEventListener( "pointermove", event => this.drag?.move( event ) )
		// comes when the pointer is let go, and when the browser takes the pointer away
		this.handle.addEventListener( "lostpointercapture", () => this.letGo() )
		this.handle.addEventListener( "dblclick", () => this.widths.forget( this.names ) )
	}

	attach() {
		this.column.append( this.handle )
	}

	// A drag still under way ends here: once the handle is gone, the browser tells the document it lost the pointer, not the handle.
	detach() {
		this.letGo()
		this.handle.remove()
	}

	// The main button alone drags; the others open a menu or scroll.
	grab( event ) {
		if( event.button !== 0 ) return
		this.drag = new Drag( this, event )
		this.drag.start()
	}

	letGo() {
		this.drag?.end()
		this.drag = null
	}

	get shell() {
		return this.widths.shell
	}
}

// The menu's right edge: the menu grows as the pointer moves right, and main gives it the room down to main's least width.
class MenuEdge extends Edge {
	get names() { return [ "menu" ] }

	widthsAfter( room, by ) {
		return { menu: within( room.widthOf( "menu" ) + by, room.leastOf( "menu" ), room.widthOf( "menu" ) + room.spare ) }
	}
}

// Side's left edge: side grows as the pointer moves left, and main gives it the room down to main's least width.
class SideEdge extends Edge {
	get names() { return [ "side" ] }

	widthsAfter( room, by ) {
		return { side: within( room.widthOf( "side" ) - by, room.leastOf( "side" ), room.widthOf( "side" ) + room.spare ) }
	}
}

// More's left edge, the line between side and more: more grows as the pointer moves left and side gives it the room, so the
// two together keep their width and main does not move.
class MoreEdge extends Edge {
	get names() { return [ "side", "more" ] }

	widthsAfter( room, by ) {
		const both = room.widthOf( "side" ) + room.widthOf( "more" )
		const more = within( room.widthOf( "more" ) - by, room.leastOf( "more" ), both - room.leastOf( "side" ) )
		return { side: both - more, more }
	}
}

// One drag of an edge, from the press to the release. The handle holds the pointer (setPointerCapture), so the drag goes on
// wherever the pointer goes, over a frame or out of the window; #shell is marked resizing, so the columns follow at once.
// Every column that shows, but main, holds the width it had as the drag started, unless the edge changes it: shell.css lets
// side and more give way as well as main where the window is short of room, and a drag must move only the two columns
// beside its edge. The widths the drag leaves are the ones kept for the next page.
class Drag {
	constructor( edge, event ) {
		this.edge = edge
		this.room = new Room( edge.shell )
		this.pointer = event.pointerId
		this.from = event.clientX
		this.resized = null
	}

	start() {
		this.edge.handle.setPointerCapture( this.pointer )
		this.edge.shell.classList.add( "resizing" )
	}

	move( event ) {
		this.resized = { ...this.room.held, ...this.edge.widthsAfter( this.room, event.clientX - this.from ) }
		this.edge.widths.set( this.resized )
	}

	end() {
		this.edge.shell.classList.remove( "resizing" )
		if( this.resized ) this.edge.widths.keep( this.resized )
	}
}

// The columns' widths as a drag starts, and the least width each may be dragged to. A column already narrower than its least,
// in a window too small for it, may stay as it is but not narrow further.
class Room {
	constructor( shell ) {
		const style = getComputedStyle( shell )
		// the columns the page has: it may leave out any of them, though not those beside a handle
		const columns = COLUMNS.map( name => shell.querySelector( `#${ name }` ) ).filter( Boolean )
		const shown = columnsShownBy( layoutOf( shell ) )
		this.widths = Object.fromEntries( columns.map( column => [ column.id, column.getBoundingClientRect().width ] ) )
		// main is never in shown, as it always shows; a folded column is out of the way, and keeps the width it had before
		this.heldNames = Object.keys( this.widths ).filter( name => shown[ name ] && !shell.classList.contains( `fold-${ name }` ) )
		this.leastWidths = { menu: MENU_LEAST_WIDTH, ...leastWidthsIn( style ) }
	}

	widthOf( name ) {
		return this.widths[ name ]
	}

	// the widths of the columns that show and have a width of their own: all but main
	get held() {
		return Object.fromEntries( this.heldNames.map( name => [ name, this.widthOf( name ) ] ) )
	}

	leastOf( name ) {
		return Math.min( this.leastWidths[ name ], this.widthOf( name ) )
	}

	// what main can give before it reaches its least width, or its width if it is narrower already: never less than nothing
	get spare() {
		return this.widthOf( "main" ) - this.leastOf( "main" )
	}
}

// The dragged widths, as custom properties on #shell, where shell.css reads them, and as the copy kept for the next page.
class Widths {
	constructor( shell, storage ) {
		this.shell = shell
		this.storage = storage
	}

	restore() {
		this.set( this.storage.read() )
	}

	set( widths ) {
		for( const [ name, width ] of Object.entries( widths ) ) this.shell.style.setProperty( `--shell-${ name }-width`, `${ width }px` )
	}

	keep( widths ) {
		this.storage.write( { ...this.storage.read(), ...widths } )
	}

	forget( names ) {
		const kept = this.storage.read()
		for( const name of names ) {
			this.shell.style.removeProperty( `--shell-${ name }-width` )
			delete kept[ name ]
		}
		this.storage.write( kept )
	}
}

// The browser's local storage, where it lets the page store. In a frame that refuses storage (sandbox="allow-scripts"), the
// widths last only while the page is open: storage is a convenience, never a requirement.
class Store {
	read() {
		try {
			return JSON.parse( localStorage.getItem( STORAGE_KEY ) ) ?? {}
		} catch {
			return {}
		}
	}

	write( widths ) {
		try {
			localStorage.setItem( STORAGE_KEY, JSON.stringify( widths ) )
		} catch {
			// refused: the widths stay on #shell while the page is open
		}
	}
}

// value, but no less than least and no more than most
function within( value, least, most ) {
	return Math.min( Math.max( value, least ), most )
}

// A width shell.css registers as a length, in px: the browser computes it so, whatever unit the page wrote it in.
function lengthOf( style, property ) {
	return parseFloat( style.getPropertyValue( property ) )
}

// main's, side's and more's least widths, from #shell's computed style
function leastWidthsIn( style ) {
	return { main: lengthOf( style, "--shell-main-min-width" ), side: lengthOf( style, "--shell-side-min-width" ), more: lengthOf( style, "--shell-more-min-width" ) }
}

// ---- Folding columns away --------------------------------------------------------------------------------------------------
//
// Where the window is too narrow for the columns a layout shows, each at its least width, and the menu at its whole width, as it
// never gives way, connect( shell ) folds them away one at a time, the menu, then main, then side, and unfolds them when the
// window has room again. The column opened last never folds: it is the one being read. A fold is a class on #shell,
// fold-menu, fold-main or fold-side, and shell.css slides the column shut. A menu toggleMenu shows, from hidden or from
// folded, is the column opened last: it is kept, and the next column folds in its place, until the layout changes again.
//
// The objects, before their classes (CODING 2.2):
// - Folds owns the fold classes on one #shell, and the one thing it remembers, whether the menu is kept. It watches #shell's
//   size, and its classes and style, where the layout and the dragged widths are, and fits the columns to them.
// - A Fit is the room #shell has and the columns a layout shows, measured once, and answers which columns fold.

const FOLDING_ORDER = [ "menu", "main", "side" ]

class Folds {
	constructor( shell ) {
		this.shell = shell
		this.layout = null
		this.menuKept = false
		this.resizes = new ResizeObserver( () => this.fit() )
		this.changes = new MutationObserver( () => this.fit() )
	}

	watch() {
		this.resizes.observe( this.shell )
		this.changes.observe( this.shell, { attributeFilter: [ "class", "style" ] } )
		this.fit()      // at once, so a page opened in a narrow window does not show its columns squeezed for a frame
	}

	unwatch() {
		this.resizes.disconnect()
		this.changes.disconnect()
		this.fold( [] )
	}

	folded( name ) {
		return this.shell.classList.contains( `fold-${ name }` )
	}

	// The menu is kept for the layout it shows in: noted here at once, as the change that showed it is a change of layout,
	// which would otherwise let the menu go.
	keepMenu() {
		this.layout = layoutOf( this.shell )
		this.menuKept = true
		this.fit()
	}

	fit() {
		const layout = layoutOf( this.shell )
		if( layout !== this.layout ) this.menuKept = false      // the menu was kept for the layout it was pressed in
		this.layout = layout
		this.fold( new Fit( this.shell, columnsShownBy( layout ), this.menuKept ).folded )
	}

	// classList.toggle changes nothing where a class is already as asked, so the watcher hears no change of its own making
	fold( names ) {
		for( const name of FOLDING_ORDER ) this.shell.classList.toggle( `fold-${ name }`, names.includes( name ) )
	}
}

class Fit {
	constructor( shell, shown, menuKept ) {
		const style = getComputedStyle( shell )
		this.room = shell.clientWidth
		this.shown = COLUMNS.filter( name => name === "main" || shown[ name ] )
		this.menuKept = menuKept
		this.leastWidths = { menu: lengthOf( style, "--shell-menu-width" ), ...leastWidthsIn( style ) }
	}

	// the columns that fold, in order, until those left fit
	get folded() {
		const folded = []
		let need = this.shown.reduce( ( sum, name ) => sum + this.leastWidths[ name ], 0 )
		for( const name of this.foldable ) {
			if( need <= this.room ) break
			folded.push( name )
			need -= this.leastWidths[ name ]
		}
		return folded
	}

	// the columns that may fold, in the order they do: never the one opened last, nor a menu kept
	get foldable() {
		const last = this.shown.at( -1 )
		return FOLDING_ORDER.filter( name => this.shown.includes( name ) && name !== last && !( name === "menu" && this.menuKept ) )
	}
}
