import { Controller } from "@hotwired/stimulus"

// Inline editing of one attribute: the field EditableHelper#editable renders. Read, it shows the value, and a pencil while the
// pointer is over it. The pencil opens the field; × or Escape closes it unchanged. The ✓ shows only once the value has
// changed, and saves it, as Enter does in a field and Cmd or Ctrl with Enter in a textarea. Leaving a field saves a change and
// drops an unchanged one, and opening another field leaves this one: one field is edited at a time.
// The server answers a save by rendering the field again, read, or still being edited with its error.
// A new row (EditableHelper#editable_new, creating) is always open, and has several fields: ✓ shows once anything is typed in
// them, × or Escape empties them, and leaving the row, or opening a field elsewhere, keeps what was typed.
export default class extends Controller {
	static targets = [ "read", "pencil", "form", "input", "save", "picked", "error", "multiSelect", "hiddenValues", "dateInput", "dateValue" ]
	static values = { editing: Boolean, creating: Boolean }

	connect() {
		this.leaveWhenAnotherOpens = this.leaveWhenAnotherOpens.bind( this )
		window.addEventListener( "editable:open", this.leaveWhenAnotherOpens )
		if( this.editingValue ) this.open()
		// A new row drawn again with what was typed, as when the server refused it, shows ✓ at once.
		if( this.creatingValue ) this.compare()
	}

	disconnect() {
		window.removeEventListener( "editable:open", this.leaveWhenAnotherOpens )
	}

	edit( event ) {
		event?.preventDefault()
		this.open()
	}

	cancel( event ) {
		event?.preventDefault()
		this.submitting = false
		if( this.creatingValue ) return this.empty()

		this.formTarget.hidden = true
		this.readTarget.hidden = false
		this.formTarget.reset()
		this.nameFile()
		this.compare()
	}

	// Leaving the field saves a change and drops an unchanged value.
	leave() {
		if( this.creatingValue || this.formTarget.hidden || this.submitting ) return
		if( this.changed ) this.save()
		else this.cancel()
	}

	save() {
		if( this.submitting ) return
		if( !this.changed ) return this.cancel()
		this.formTarget.requestSubmit()
	}

	// Every submit, by ✓, Enter or leaving the field, passes here (submit->editable#beforeSubmit). From it until the server
	// replaces the field, a submit is refused before Turbo sends it: a ✓ submits the form itself, not through save, and the
	// field losing its focus, or a second press, before the answer sent it twice (Space, 6 December 2026). A save the server
	// never answered leaves the field open; opening it again starts afresh.
	// Carbon's date picker and multi-select keep their values in their own form; the canonical fields Rails reads are
	// written from them before every submit, and before every comparison, which calls this without an event.
	beforeSubmit( event ) {
		if( event?.type === "submit" ) {
			if( this.submitting ) return event.preventDefault()
			this.submitting = true
		}
		this.syncMultiSelect()
		this.syncDateValue()
	}

	// Shows the ✓ only while the value differs from the one the field opened with.
	compare() {
		if( this.hasSaveTarget ) this.saveTarget.hidden = !this.changed
	}

	handleKeydown( event ) {
		// Enter that ends a word being composed, as in a Chinese input method, belongs to the input method.
		if( event.isComposing || event.keyCode === 229 ) return
		if( event.key === "Escape" ) {
			event.preventDefault()
			this.cancel()
			if( this.hasPencilTarget ) this.pencilTarget.focus()
			return
		}
		if( event.key !== "Enter" || event.target.tagName === "BUTTON" ) return
		if( event.target.tagName === "TEXTAREA" && !( event.metaKey || event.ctrlKey ) ) return

		event.preventDefault()
		this.save()
	}

	// A press on ✓ or × keeps the focus in the field, so the field does not lose it, and save or drop the value, before the
	// button acts.
	holdFocus( event ) {
		event.preventDefault()
	}

	// A save the server never answered, as when the network fails, leaves the field open; opening it again starts afresh.
	open() {
		this.submitting = false
		window.dispatchEvent( new CustomEvent( "editable:open", { detail: this } ) )
		this.readTarget.hidden = true
		this.formTarget.hidden = false
		this.hydrateMultiSelectSelection()
		this.beforeSubmit()
		this.openedWith = this.snapshot()
		this.compare()
		this.focusInput()
	}

	leaveWhenAnotherOpens( event ) {
		if( event.detail !== this ) this.leave()
	}

	// A field has changed from the value it opened with; a new row, once anything is typed in it.
	get changed() {
		if( this.creatingValue ) return this.inputTargets.some( input => input.value.trim() !== "" )

		return this.openedWith !== undefined && this.snapshot() !== this.openedWith
	}

	// A new row emptied, as × or Escape leaves it, with the reasons it was refused gone too.
	empty() {
		this.inputTargets.forEach( input => input.value = "" )
		if( this.hasErrorTarget ) this.errorTarget.hidden = true
		this.compare()
	}

	// The form's values as they would be submitted, each as comparableValue has it: read straight into URLSearchParams,
	// every file and no file alike was "[object File]", so choosing one was no change (Space 08c39fc, 6 December 2026).
	snapshot() {
		this.beforeSubmit()
		const values = [ ...new FormData( this.formTarget ) ].map( ( [ name, value ] ) => [ name, comparableValue( value ) ] )
		return new URLSearchParams( values ).toString()
	}

	// Focuses the field with the caret after its value, where a correction is typed. A number or file field has no caret to
	// place, and refuses one.
	focusInput() {
		requestAnimationFrame( () => {
			if( !this.hasInputTarget ) return
			this.inputTarget.focus()
			const end = this.inputTarget.value.length
			if( this.inputTarget.selectionStart != null ) this.inputTarget.setSelectionRange( end, end )
		} )
	}

	// ---- A file -------------------------------------------------------------------------------
	// The place reads the name of the file chosen, or asks for one; a file dropped on it is the file chosen.

	nameFile() {
		if( !this.hasPickedTarget ) return

		const file = this.inputTarget.files?.[ 0 ]
		this.pickedTarget.textContent = file ? file.name : this.pickedTarget.dataset.asking
	}

	hoverFile( event ) {
		event.preventDefault()
		event.currentTarget.classList.add( "editable-drop--over" )
	}

	leaveFile( event ) {
		event.currentTarget.classList.remove( "editable-drop--over" )
	}

	// Only the first of several files dropped is chosen: given them all, the form sent each under the field's one name, and
	// Rails kept the last, while the place named the first (audit of Shell 0.8.0).
	dropFile( event ) {
		event.preventDefault()
		this.leaveFile( event )
		const file = event.dataTransfer?.files[ 0 ]
		if( !file ) return

		const chosen = new DataTransfer()
		chosen.items.add( file )
		this.inputTarget.files = chosen.files
		this.inputTarget.dispatchEvent( new Event( "change", { bubbles: true } ) )
	}

	// ---- Carbon's multi-select ----------------------------------------------------------------
	// Its chosen values are mirrored into hidden fields, one per value or one joined with commas, as the param's name asks.

	syncMultiSelect() {
		if( !this.hasMultiSelectTarget || !this.hasHiddenValuesTarget ) return

		const codes = this.readSelectedMultiSelectCodes()
		const placeholderWhenBlank = this.multiSelectTarget.dataset.placeholderWhenBlank || ""
		const paramName = this.hiddenValuesTarget.dataset.paramName || ""
		const paramMode = this.hiddenValuesTarget.dataset.paramMode || "array"

		this.multiSelectTarget.setAttribute( "label", codes.length > 0 ? "" : placeholderWhenBlank )
		this.hiddenValuesTarget.replaceChildren()
		if( !paramName ) return

		const values = paramMode === "csv" ? [ codes.join( "," ) ] : codes
		values.forEach( value => this.hiddenValuesTarget.append( hiddenInput( paramName, value ) ) )
	}

	// Reads the chosen values from the items and from the component's value, since Carbon reflects them at different times.
	readSelectedMultiSelectCodes() {
		const fromItems = Array.from( this.multiSelectTarget.querySelectorAll( "cds-multi-select-item" ) )
			.filter( item => item.selected || item.hasAttribute( "selected" ) )
			.map( item => item.value || item.getAttribute( "value" ) )
			.filter( Boolean )
		if( fromItems.length > 0 ) return [ ...new Set( fromItems ) ]

		return parseCodes( this.multiSelectValue() )
	}

	// Why: Carbon does not always reflect the items the server marked selected, so opening the field marks them again.
	hydrateMultiSelectSelection() {
		if( !this.hasMultiSelectTarget ) return

		const codes = parseCodes( this.multiSelectValue() )
		if( codes.length === 0 ) return

		const chosen = new Set( codes )
		const apply = () => {
			this.multiSelectTarget.querySelectorAll( "cds-multi-select-item" ).forEach( item => {
				item.selected = chosen.has( item.value || item.getAttribute( "value" ) || "" )
				item.toggleAttribute( "selected", item.selected )
			} )
			this.multiSelectTarget.value = codes.join( "," )
			this.multiSelectTarget.setAttribute( "value", codes.join( "," ) )
		}
		apply()
		requestAnimationFrame( apply )
	}

	multiSelectValue() {
		return this.multiSelectTarget.dataset.selectedValues || this.multiSelectTarget.value || this.multiSelectTarget.getAttribute( "value" ) || ""
	}

	// ---- Carbon's date picker -----------------------------------------------------------------
	// It shows mm/dd/yyyy; Rails reads YYYY-MM-DD from the hidden field beside it.

	syncDateValue() {
		if( !this.hasDateInputTarget || !this.hasDateValueTarget ) return

		const shown = this.readDateInputValue()
		const american = shown.match( /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/ )
		this.dateValueTarget.value = american ? `${ american[ 3 ] }-${ american[ 1 ].padStart( 2, "0" ) }-${ american[ 2 ].padStart( 2, "0" ) }` : shown
	}

	// Reads the date from the component's value, its attribute, or the input inside it, whichever Carbon has set.
	readDateInputValue() {
		const input = this.dateInputTarget
		const candidates = [ input.value, input.getAttribute( "value" ), input.shadowRoot?.querySelector( "input" )?.value, input.querySelector( "input" )?.value ]
		return candidates.map( value => value?.toString().trim() ).find( Boolean ) || ""
	}
}

function hiddenInput( name, value ) {
	const input = document.createElement( "input" )
	input.type = "hidden"
	input.name = name
	input.value = value
	return input
}

// What a form value is compared as: text as it is; a chosen file as its name, size and time, so choosing another is a
// change; and a file field with nothing chosen, which sends a nameless empty file, as nothing.
function comparableValue( value ) {
	if( !( value instanceof File ) ) return value
	if( !value.name ) return ""

	return [ value.name, value.size, value.lastModified ].join( "/" )
}

function parseCodes( raw ) {
	return raw.toString().split( "," ).map( code => code.trim() ).filter( code => code.length > 0 )
}
