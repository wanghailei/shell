// On side or more, as Nexus and Space draw them: the column's body is a Turbo Frame (frame target), and its head holds back
// and forward buttons (back and forward targets). Each column remembers what its frame has shown, each page once, and back
// and forward show it again. A page visit draws the columns afresh, so a new page starts with empty histories.
//
// The column's head, neck and foot show what the page in its body gives for each, a <template> given as the givenTitle,
// givenNeck or givenFoot target: by a frame visit, which empties the parts its page gives nothing for, or by a stream, which
// changes only the parts it brings. A stream that shows a record gives its address as a givenAddress target (data-url), so
// back and forward reach it too.
//
//   <aside id="side" data-controller="column">
//     <div class="head">
//       <button class="icon-button" data-column-target="back" data-action="column#back">…</button>
//       <button class="icon-button" data-column-target="forward" data-action="column#forward">…</button>
//       <span class="title" data-column-target="title"></span>
//       <button class="icon-button" data-action="shell#hideSide">…</button>
//     </div>
//     <div class="neck"><span></span><span data-column-target="neck"></span></div>
//     <div class="body"><turbo-frame id="side_body_frame" data-column-target="frame" data-action="turbo:frame-load->column#load"></turbo-frame></div>
//     <div class="foot"><span></span><span data-column-target="foot"></span></div>
//   </aside>
import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
	static targets = [ "frame", "back", "forward", "title", "neck", "foot", "givenTitle", "givenNeck", "givenFoot", "givenAddress" ]

	connect() {
		this.history = []
		this.position = -1
		this.returning = false
		this.paint()
	}

	back() {
		this.go( this.position - 1 )
	}

	forward() {
		this.go( this.position + 1 )
	}

	// turbo:frame-load: a page has come into the body by a frame visit
	load() {
		if( this.returning ) {
			this.returning = false
		} else {
			this.record( this.frameTarget.src )
		}
		if( !this.hasGivenTitleTarget && this.hasTitleTarget ) this.titleTarget.replaceChildren()
		if( !this.hasGivenNeckTarget && this.hasNeckTarget ) this.neckTarget.replaceChildren()
		if( !this.hasGivenFootTarget && this.hasFootTarget ) this.footTarget.replaceChildren()
		this.paint()
	}

	// a stream has put in the body what this address shows
	givenAddressTargetConnected( given ) {
		this.record( given.dataset.url )
		this.paint()
	}

	givenTitleTargetConnected( given ) {
		this.show( this.titleTarget, given )
	}

	givenNeckTargetConnected( given ) {
		this.show( this.neckTarget, given )
	}

	givenFootTargetConnected( given ) {
		this.show( this.footTarget, given )
	}

	show( part, given ) {
		part.replaceChildren( given.content.cloneNode( true ) )
	}

	// a new step after the one shown, unless it is the one shown again; the steps after it are dropped, as a browser's are
	record( address ) {
		const url = new URL( address, document.baseURI ).href
		if( url === this.history[ this.position ] ) return
		this.history = this.history.slice( 0, this.position + 1 )
		this.history.push( url )
		this.position = this.history.length - 1
	}

	go( position ) {
		if( position < 0 || position >= this.history.length ) return
		this.position = position
		this.returning = true
		// the frame loads again only when its address changes, and a stream may have shown something else at the same address
		if( this.frameTarget.src && new URL( this.frameTarget.src, document.baseURI ).href === this.history[ position ] ) {
			this.frameTarget.reload()
		} else {
			this.frameTarget.src = this.history[ position ]
		}
		this.paint()
	}

	paint() {
		this.backTarget.toggleAttribute( "disabled", this.position <= 0 )
		this.forwardTarget.toggleAttribute( "disabled", this.position >= this.history.length - 1 )
	}
}
