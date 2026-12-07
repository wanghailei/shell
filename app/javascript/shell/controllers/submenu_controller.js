import { Controller } from "@hotwired/stimulus"

// A submenu in a menu that stays across page visits (data-turbo-permanent): Turbo keeps the menu drawn for the first page
// and throws away the new page's copy, so the current item would stay the first page's. Before each visit renders, the
// submenu takes the marking the server drew into the new page's copy of it, so the rule stays the submenu helper's alone,
// with the page's own `current:`. A submenu that is not kept is replaced with the page, and taking its marking is harmless.
export default class extends Controller {
	static targets = [ "item" ]

	connect() {
		this.follow = this.follow.bind( this )
		document.addEventListener( "turbo:before-render", this.follow )
	}

	disconnect() { document.removeEventListener( "turbo:before-render", this.follow ) }

	// The new page's copy is found by its title, which names a submenu in its menu; a page without it leaves the marking alone.
	follow( event ) {
		const drawn = [ ...event.detail.newBody.querySelectorAll( "cds-side-nav-menu" ) ].find( menu => menu.getAttribute( "title" ) === this.element.getAttribute( "title" ) )
		if( !drawn ) return
		const current = [ ...drawn.querySelectorAll( "cds-side-nav-menu-item[active]" ) ].map( item => item.getAttribute( "href" ) )
		for( const item of this.itemTargets ) {
			const here = current.includes( item.getAttribute( "href" ) )
			item.toggleAttribute( "active", here )
			if( here ) item.setAttribute( "aria-current", "page" )
			else item.removeAttribute( "aria-current" )
		}
		const holding = drawn.hasAttribute( "active" )
		this.element.toggleAttribute( "active", holding )
		// opened when it holds the page; left as the person left it otherwise
		if( holding ) this.element.toggleAttribute( "expanded", true )
	}
}
