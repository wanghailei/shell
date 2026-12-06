require "application_system_test_case"

# Shell 0.8.0: a file edited inline, as Space's drawings are. The pencil opens a place to drop a file or choose one, of the
# kinds the field accepts; ✓ shows once one is chosen, touching the place, and × after it; ✓ sends the file, and the server
# answers with the field read again, or still open with the reason it refused the file.
class EditableFileTest < ApplicationSystemTestCase
	setup do
		@store = stores( :hangzhou )
		visit root_path
	end

	test "When a file field opens, it asks for a file of the kinds it accepts, and shows ✓ only once one is chosen" do
		open_field :drawing

		assert field( :drawing ).has_css?( ".editable-drop", text: "Drop a file here, or choose one" )
		assert_equal ".pdf,.png,.jpg,.jpeg", field( :drawing ).find( "input[type=file]", visible: :all )[ :accept ]
		assert field( :drawing ).has_no_button?( "Save" )

		choose_file "plan.pdf"

		assert field( :drawing ).has_button?( "Save" )
		assert field( :drawing ).has_css?( ".editable-drop", text: "plan.pdf" )
	end

	test "When a file is chosen, the place, ✓ and × touch, and ✓ is the primary button" do
		open_field :drawing
		find( "#main .head .title" ).hover
		before = evaluate_script( "document.querySelector( '##{ dom_id( @store, :drawing ) } .editable-drop' ).getBoundingClientRect().right" )
		assert_equal evaluate_script( "document.querySelector( '##{ dom_id( @store, :drawing ) } .editable-cancel' ).getBoundingClientRect().left" ), before
		choose_file "plan.pdf"
		assert field( :drawing ).has_button?( "Save" )
		find( "#main .head .title" ).hover

		look = evaluate_script( <<~JS )
			( () => {
				const field = document.getElementById( "#{ dom_id( @store, :drawing ) }" )
				const edge = selector => field.querySelector( selector ).getBoundingClientRect()
				return { place: edge( ".editable-drop" ), save: edge( ".editable-save" ), cancel: edge( ".editable-cancel" ), blue: getComputedStyle( field.querySelector( ".editable-save" ) ).backgroundColor }
			} )()
		JS
		assert_equal look[ "place" ][ "right" ], look[ "save" ][ "left" ]
		assert_equal look[ "save" ][ "right" ], look[ "cancel" ][ "left" ]
		assert_equal [ 40, 40 ], [ look[ "save" ][ "width" ], look[ "save" ][ "height" ] ]
		assert_equal look[ "place" ][ "height" ], look[ "save" ][ "height" ]
		assert_equal "rgb(15, 98, 254)", look[ "blue" ]
	end

	test "When ✓ is pressed, the file is saved, sent once, and the field reads its name" do
		open_field :drawing
		choose_file "plan.pdf"
		count_submits
		field( :drawing ).click_button "Save"

		assert field( :drawing ).has_css?( ".editable-value", text: "plan.pdf" )
		assert_equal "plan.pdf", @store.reload.drawing.filename.to_s
		assert_equal 1, evaluate_script( "window.submits" )
	end

	test "When the server refuses the file, the field stays open with the reason under it" do
		open_field :drawing
		choose_file "notes.txt"
		field( :drawing ).click_button "Save"

		assert field( :drawing ).has_css?( ".editable-error", text: "can only be a PDF, PNG or JPG" )
		assert field( :drawing ).has_css?( ".editable-drop" )
		assert_not @store.reload.drawing.attached?
	end

	test "When a file is dropped on the field, it is the file chosen" do
		open_field :drawing

		execute_script( <<~JS )
			const files = new DataTransfer()
			files.items.add( new File( [ "%PDF-1.4" ], "dropped.pdf", { type: "application/pdf" } ) )
			document.querySelector( "##{ dom_id( @store, :drawing ) } .editable-drop" ).dispatchEvent( new DragEvent( "drop", { dataTransfer: files, bubbles: true, cancelable: true } ) )
		JS

		assert field( :drawing ).has_css?( ".editable-drop", text: "dropped.pdf" )
		field( :drawing ).click_button "Save"
		assert field( :drawing ).has_css?( ".editable-value", text: "dropped.pdf" )
	end

	# A drop of several files sent them all under the field's one name, and Rails kept the last, while the place named the first.
	test "When several files are dropped on the field, the first is the file chosen, shown and saved" do
		open_field :drawing

		execute_script( <<~JS )
			const files = new DataTransfer()
			files.items.add( new File( [ "%PDF-1.4" ], "first.pdf", { type: "application/pdf" } ) )
			files.items.add( new File( [ "%PDF-1.4" ], "second.pdf", { type: "application/pdf" } ) )
			document.querySelector( "##{ dom_id( @store, :drawing ) } .editable-drop" ).dispatchEvent( new DragEvent( "drop", { dataTransfer: files, bubbles: true, cancelable: true } ) )
		JS

		assert field( :drawing ).has_css?( ".editable-drop", text: "first.pdf" )
		field( :drawing ).click_button "Save"
		assert field( :drawing ).has_css?( ".editable-value", text: "first.pdf" )
		assert_equal "first.pdf", @store.reload.drawing.filename.to_s
	end

	test "When the server refuses a file in place of a saved one, the saved one stays, and × shows it" do
		@store.drawing.attach( io: file_fixture( "plan.pdf" ).open, filename: "plan.pdf", content_type: "application/pdf" )
		visit root_path
		open_field :drawing
		choose_file "notes.txt"
		field( :drawing ).click_button "Save"

		assert field( :drawing ).has_css?( ".editable-error", text: "can only be a PDF, PNG or JPG" )
		assert_equal "plan.pdf", @store.reload.drawing.filename.to_s
		field( :drawing ).click_button "Cancel"
		assert field( :drawing ).has_css?( ".editable-value", text: "plan.pdf" )
		open_field :drawing
		assert field( :drawing ).has_css?( ".editable-drop", text: "Drop a file here, or choose one" )
		assert field( :drawing ).has_no_button?( "Save" )
	end

	test "When × is pressed after a file is chosen, the field closes, and opens again asking afresh" do
		open_field :drawing
		choose_file "plan.pdf"
		field( :drawing ).click_button "Cancel"

		assert field( :drawing ).has_css?( ".editable-value", text: "No drawing yet" )
		open_field :drawing
		assert field( :drawing ).has_css?( ".editable-drop", text: "Drop a file here, or choose one" )
		assert field( :drawing ).has_no_button?( "Save" )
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

	def choose_file( name )
		field( :drawing ).find( "input[type=file]", visible: :all ).set( file_fixture( name ).to_s )
	end

	# Counts every request a form of the page sends from now on, in window.submits, as Turbo starts each one.
	def count_submits
		execute_script( "window.submits = 0; document.addEventListener( 'turbo:submit-start', () => window.submits++ )" )
	end
end
