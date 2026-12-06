require "application_system_test_case"

# Shell 0.5.0: inline editing, as Hailei set it out on 2026-12-06. The pencil shows only while the pointer is over a field;
# the pencil opens the field; the ✓ shows only once the value has changed; ✓ and × sit on the field's line; one field is
# edited at a time.
class EditableTest < ApplicationSystemTestCase
	setup do
		@store = stores( :hangzhou )
		visit root_path
	end

	test "When the pointer is over a field, its pencil shows; elsewhere it keeps its place unseen" do
		pencil = field( :name ).find( ".editable-edit", visible: :all )
		assert_not pencil.visible?
		place = pencil.rect

		field( :name ).hover
		assert pencil.visible?
		assert_equal place.to_h, pencil.rect.to_h
	end

	# The page marks a label and its field one row, editable-row; the pointer anywhere over it shows the pencil (Hailei, 6 December 2026).
	test "When the pointer is over a field's label, its pencil shows, and nothing moves" do
		pencil = field( :name ).find( ".editable-edit", visible: :all )
		place = pencil.rect

		find( ".editable-row dt", exact_text: "Name" ).hover
		assert pencil.visible?
		assert_equal place.to_h, pencil.rect.to_h
	end

	test "When the keyboard reaches a field's pencil, the pencil shows" do
		pencil = field( :name ).find( ".editable-edit", visible: :all )
		pencil.execute_script( "this.focus()" )

		assert pencil.visible?
	end

	test "When the pencil is pressed, the field opens with × and no ✓" do
		open_field :name

		assert_equal "Hangzhou Store", field( :name ).find( "input.editable-input" ).value
		assert field( :name ).has_button?( "Cancel" )
		assert field( :name ).has_no_button?( "Save" )
	end

	# An app may put the editable controller on a form of its own with a file field in it, as Space does.
	test "When a file is chosen in a field's form, ✓ shows, and when the choice is taken back, it goes" do
		field( :name ).find( "form", visible: :all ).execute_script( "this.insertAdjacentHTML( 'beforeend', '<input type=\"file\" name=\"store[logo]\">' )" )
		open_field :name
		assert field( :name ).has_no_button?( "Save" )

		file = field( :name ).find( "input[type=file]" )
		file.set Rails.root.join( "Gemfile" ).to_s
		assert field( :name ).has_button?( "Save" )

		file.execute_script( "this.value = ''; this.dispatchEvent( new Event( 'change', { bubbles: true } ) )" )
		assert field( :name ).has_no_button?( "Save" )
	end

	# Shell 0.7.1: Hailei's design (Space's 组件库, design 04).
	test "When a value changes, ✓ is the primary button, solid blue with a white tick, × stays plain, and both touch the field" do
		open_field :name
		field( :name ).find( "input.editable-input" ).send_keys " West"
		assert field( :name ).has_button?( "Save" )
		find( "#main .head .title" ).hover

		look = evaluate_script( <<~JS )
			( () => {
				const field = document.getElementById( "#{ dom_id( @store, :name ) }" )
				const style = selector => getComputedStyle( field.querySelector( selector ) )
				const edge = selector => field.querySelector( selector ).getBoundingClientRect()
				return { save: style( ".editable-save" ).backgroundColor, tick: style( ".editable-save svg" ).fill, cancel: style( ".editable-cancel" ).backgroundColor,
					input: edge( ".editable-input" ).right, saveLeft: edge( ".editable-save" ).left, saveRight: edge( ".editable-save" ).right, cancelLeft: edge( ".editable-cancel" ).left }
			} )()
		JS
		assert_equal "rgb(15, 98, 254)", look[ "save" ]
		assert_equal "rgb(255, 255, 255)", look[ "tick" ]
		assert_equal "rgba(0, 0, 0, 0)", look[ "cancel" ]
		assert_equal look[ "input" ], look[ "saveLeft" ]
		assert_equal look[ "saveRight" ], look[ "cancelLeft" ]
	end

	# Shell 0.8.0: the ✓'s cell, kept unseen while the value was unchanged, read as a gap between the field and × (Space,
	# 6 December 2026).
	test "When a field opens unchanged, it runs to the ×, and narrows for ✓ once the value changes" do
		open_field :name
		find( "#main .head .title" ).hover
		edges = <<~JS
			( () => {
				const field = document.getElementById( "#{ dom_id( @store, :name ) }" )
				const edge = selector => field.querySelector( selector ).getBoundingClientRect()
				return { input: edge( ".editable-input" ).right, cancel: edge( ".editable-cancel" ).left }
			} )()
		JS

		unchanged = evaluate_script( edges )
		assert_equal unchanged[ "input" ], unchanged[ "cancel" ]

		field( :name ).find( "input.editable-input" ).send_keys " West"
		assert field( :name ).has_button?( "Save" )
		changed = evaluate_script( edges )
		assert_equal unchanged[ "input" ] - 40, changed[ "input" ]
	end

	test "When the pencil opens a field, what is typed goes at the end of its value" do
		open_field :name
		field( :name ).find( "input.editable-input" ).send_keys " West"

		assert_equal "Hangzhou Store West", field( :name ).find( "input.editable-input" ).value
	end

	test "When the value changes, the ✓ shows on the field's line, beside the ×" do
		open_field :name
		field( :name ).find( "input.editable-input" ).fill_in with: "Hangzhou West Lake Store"

		save = field( :name ).find_button( "Save" )
		cancel = field( :name ).find_button( "Cancel" )
		input = field( :name ).find( "input.editable-input" )
		assert_equal [ input.rect.y, input.rect.height ], [ save.rect.y, save.rect.height ]
		assert_equal save.rect.y, cancel.rect.y
	end

	test "When the value is changed back, the ✓ goes" do
		open_field :name
		input = field( :name ).find( "input.editable-input" )
		input.fill_in with: "Hangzhou West Lake Store"
		input.fill_in with: "Hangzhou Store"

		assert field( :name ).has_no_button?( "Save" )
	end

	test "When Enter is pressed after a change, the value is saved and the field is read again" do
		open_field :name
		field( :name ).find( "input.editable-input" ).fill_in with: "Hangzhou West Lake Store\n"

		assert field( :name ).has_css?( ".editable-value", text: "Hangzhou West Lake Store" )
		assert field( :name ).has_no_css?( "input.editable-input" )
		assert_text "Saved."
		assert_equal "Hangzhou West Lake Store", @store.reload.name
	end

	test "When the ✓ is pressed, the value is saved" do
		open_field :staff
		field( :staff ).find( "input.editable-input" ).fill_in with: "15"
		field( :staff ).click_button "Save"

		assert field( :staff ).has_css?( ".editable-value", text: "15" )
		assert_equal 15, @store.reload.staff
	end

	# Shell 0.7.1: Space saw one press of ✓ send two saves, the second when the field lost its focus before the answer came.
	test "When the ✓ is pressed and the field then loses its focus before the answer, the value is sent once" do
		open_field :staff
		field( :staff ).find( "input.editable-input" ).fill_in with: "15"
		count_submits

		execute_script( "const field = document.getElementById( '#{ dom_id( @store, :staff ) }' ); field.querySelector( '.editable-save' ).click(); field.querySelector( '.editable-input' ).blur()" )

		assert field( :staff ).has_css?( ".editable-value", text: "15" )
		assert_equal 1, evaluate_script( "window.submits" )
	end

	test "When the ✓ is pressed twice before the answer, the value is sent once" do
		open_field :staff
		field( :staff ).find( "input.editable-input" ).fill_in with: "15"
		count_submits

		execute_script( "const save = document.querySelector( '##{ dom_id( @store, :staff ) } .editable-save' ); save.click(); save.click()" )

		assert field( :staff ).has_css?( ".editable-value", text: "15" )
		assert_equal 1, evaluate_script( "window.submits" )
	end

	test "When Enter is pressed and the field then loses its focus before the answer, the value is sent once" do
		open_field :staff
		field( :staff ).find( "input.editable-input" ).fill_in with: "15"
		count_submits

		execute_script( "const input = document.querySelector( '##{ dom_id( @store, :staff ) } .editable-input' ); input.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Enter', bubbles: true } ) ); input.blur()" )

		assert field( :staff ).has_css?( ".editable-value", text: "15" )
		assert_equal 1, evaluate_script( "window.submits" )
	end

	test "When a changed field loses its focus, the value is sent once" do
		open_field :staff
		field( :staff ).find( "input.editable-input" ).fill_in with: "15"
		count_submits

		find( "#side .neck" ).click

		assert field( :staff ).has_css?( ".editable-value", text: "15" )
		assert_equal 1, evaluate_script( "window.submits" )
	end

	test "When Escape is pressed, the field closes and keeps its value" do
		open_field :name
		field( :name ).find( "input.editable-input" ).fill_in with: "Gone"
		field( :name ).find( "input.editable-input" ).send_keys :escape

		assert field( :name ).has_css?( ".editable-value", text: "Hangzhou Store" )
		assert_equal "Hangzhou Store", @store.reload.name
	end

	test "When the × is pressed, the field closes and keeps its value" do
		open_field :name
		field( :name ).find( "input.editable-input" ).fill_in with: "Gone"
		field( :name ).click_button "Cancel"

		assert field( :name ).has_css?( ".editable-value", text: "Hangzhou Store" )
		assert_equal "Hangzhou Store", @store.reload.name
	end

	test "When another field opens, the open one closes" do
		open_field :name
		open_field :staff

		assert field( :name ).has_no_css?( "input.editable-input" )
		assert field( :staff ).has_css?( "input.editable-input" )
	end

	test "When a field is left after a change, the change is saved" do
		open_field :name
		field( :name ).find( "input.editable-input" ).fill_in with: "Hangzhou Lake Store"
		find( "#side .neck" ).click

		assert field( :name ).has_css?( ".editable-value", text: "Hangzhou Lake Store" )
		assert_equal "Hangzhou Lake Store", @store.reload.name
	end

	test "When a textarea is left after a change, the change is saved" do
		open_field :notes
		field( :notes ).find( "textarea" ).send_keys [ :end ], " Closes at six."
		find( "#side .neck" ).click

		assert field( :notes ).has_css?( ".editable-value", text: "Opens at nine. Closes at six." )
		assert_equal "Opens at nine. Closes at six.", @store.reload.notes
	end

	test "When Enter ends a word being composed, as in a Chinese input method, nothing is saved" do
		open_field :name
		input = field( :name ).find( "input.editable-input" )
		input.send_keys "店"
		input.execute_script( "this.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true } ) )" )

		assert field( :name ).has_css?( "input.editable-input" )
		assert_equal "Hangzhou Store", @store.reload.name
	end

	test "When Cmd or Ctrl and Enter are pressed in a textarea, it is saved; Enter alone starts a new line" do
		open_field :notes
		notes = field( :notes ).find( "textarea" )
		notes.send_keys [ :end ], "\n", "Closes at nine."
		notes.send_keys [ :control, :enter ]

		assert field( :notes ).has_css?( ".editable-value", text: "Closes at nine." )
		assert_equal "Opens at nine.\nCloses at nine.", @store.reload.notes
	end

	test "When a save renders a field again, it keeps the placeholder the page gave it" do
		open_field :notes
		field( :notes ).find( "textarea" ).send_keys [ :control, "a" ], :backspace, [ :control, :enter ]

		assert field( :notes ).has_css?( ".editable-value", text: "No notes" )
	end

	test "When a choice is picked from a list, it is saved" do
		open_field :region
		field( :region ).find( "select" ).select "North"
		field( :region ).click_button "Save"

		assert field( :region ).has_css?( ".editable-value", text: "North" )
		assert_equal "North", @store.reload.region
	end

	test "When a save is refused, the field stays open with its error, and the notice says why" do
		open_field :name
		field( :name ).find( "input.editable-input" ).fill_in with: " \n"

		assert field( :name ).has_css?( ".editable-error", text: "can't be blank" )
		assert field( :name ).has_css?( "input.editable-input" )
		assert_text "Name can't be blank"
		assert_equal "Hangzhou Store", @store.reload.name
	end

	test "When a field may not be edited, the pointer over it shows no pencil" do
		field( :created_at ).hover

		assert field( :created_at ).has_no_css?( ".editable-edit", visible: :all )
	end

private

	def field( attribute )
		find( "##{ dom_id( @store, attribute ) }" )
	end

	def open_field( attribute )
		field( attribute ).hover
		field( attribute ).click_button "Edit"
		assert field( attribute ).has_css?( ".editable-form", visible: true )
	end

	# Counts every request a form of the page sends from now on, in window.submits: Turbo starts each one with
	# turbo:submit-start, and a submit refused before it sends none.
	def count_submits
		execute_script( "window.submits = 0; document.addEventListener( 'turbo:submit-start', () => window.submits++ )" )
	end
end
