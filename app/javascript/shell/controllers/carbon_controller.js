// On any element, usually #shell: Carbon's elements inside it, as Turbo renders or replaces them, are defined one by one as
// their modules load. The element is marked data-carbon="pending" while any is not, and "ready" once every one is, for a test
// or a stream to wait on. Every change inside starts a new scan, and only the latest may say ready: an older one that has
// finished waiting never does while a newer one still waits (Space, 4 December 2026).
import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
	connect() {
		this.scan = 0
		this.observer = new MutationObserver( () => this.ready() )
		this.observer.observe( this.element, { childList: true, subtree: true } )
		this.ready()
	}

	disconnect() {
		this.observer.disconnect()
		this.scan += 1      // a scan still waiting belongs to a controller gone
	}

	async ready() {
		this.scan += 1
		const scan = this.scan
		this.element.dataset.carbon = "pending"
		const names = new Set( [ ...this.element.querySelectorAll( "*" ) ].map( element => element.localName ).filter( name => name.startsWith( "cds-" ) ) )
		await Promise.all( [ ...names ].map( name => customElements.whenDefined( name ) ) )
		if( scan === this.scan ) this.element.dataset.carbon = "ready"
	}
}
