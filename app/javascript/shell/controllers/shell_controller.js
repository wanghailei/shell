// On #shell. While the element is on the page its edges can be dragged and its columns fold when the window is too narrow
// for them (shell.connect); markup and Turbo Streams change the layout through its actions, such as click->shell#showSide.
import { Controller } from "@hotwired/stimulus"
import * as shell from "shell"

export default class extends Controller {
	connect() {
		shell.connect( this.element )
	}

	disconnect() {
		shell.disconnect( this.element )
	}

	toggleMenu() {
		shell.toggleMenu( this.element )
	}

	showSide() {
		shell.showSide( this.element )
	}

	hideSide() {
		shell.hideSide( this.element )
	}

	showMore() {
		shell.showMore( this.element )
	}

	hideMore() {
		shell.hideMore( this.element )
	}
}
