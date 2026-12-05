// Shell 0.2.0 · github.com/wanghailei/shell
//
// The five ways Shell's layout changes. Each takes the #shell element and swaps its layout class for the next one;
// shell.css does the rest. Any other classes on #shell are left where they are.
// connect gives the menu, side and more an edge to drag, and disconnect takes the edges away again.
//
//   import * as shell from "shell"
//   shell.connect( document.getElementById( "shell" ) )
//   shell.showSide( document.getElementById( "shell" ) )

// The six layouts, named by the columns they show. Side always shows with more, so there is no "show-main-more".
const LAYOUTS = [ "show-main", "show-menu-main", "show-main-side", "show-menu-main-side", "show-main-side-more", "show-menu-main-side-more" ]

// Shows the menu if it is hidden, hides it if it shows; side and more stay as they are.
export function toggleMenu( shell ) {
	change( shell, columns => ( { ...columns, menu: !columns.menu } ) )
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

// Gives the menu, side and more each a handle on its edge, and the widths kept from the last page. Connecting twice does nothing more.
export function connect( shell ) {
	if( connections.has( shell ) ) return
	const widths = new Widths( shell, new Store() )
	widths.restore()
	const edges = [ "menu", "side", "more" ].map( name => shell.querySelector( `#${ name }` ) ).filter( Boolean ).map( column => Edge.for( column, widths ) )
	edges.forEach( edge => edge.attach() )
	connections.set( shell, edges )
}

// Takes the handles away again, as a Stimulus controller does when Turbo replaces the page.
export function disconnect( shell ) {
	connections.get( shell )?.forEach( edge => edge.detach() )
	connections.delete( shell )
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
		this.heldNames = Object.keys( this.widths ).filter( name => shown[ name ] )      // main is never in shown: it always shows
		// shell.css registers the least widths as lengths, so the browser gives them in px whatever unit the page wrote
		this.leastWidths = {
			menu: MENU_LEAST_WIDTH,
			main: parseFloat( style.getPropertyValue( "--shell-main-min-width" ) ),
			side: parseFloat( style.getPropertyValue( "--shell-side-min-width" ) ),
			more: parseFloat( style.getPropertyValue( "--shell-more-min-width" ) ),
		}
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
