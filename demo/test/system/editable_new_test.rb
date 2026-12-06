require "application_system_test_case"

# Shell 0.9.0: a new record made on one line under main's list, as Space's 组件库 adds a category. Its fields sit side by side,
# with one ✓ and one × after the last; ✓ shows once anything is typed, and adds the record, which the app's stream appends to
# the list as it draws the row empty again; a refusal is said under the row; × or Escape empties it.
class EditableNewTest < ApplicationSystemTestCase
	setup do
		visit root_path
	end

	test "When nothing is typed in the new row, it has no ✓; once something is, ✓ and × follow the last field, touching it" do
		assert row.has_no_button?( "Save" )

		type_in :name, "Ningbo Store"

		assert row.has_button?( "Save" )
		find( "#main .head .title" ).hover
		look = evaluate_script( <<~JS )
			( () => {
				const row = document.getElementById( "new_store" )
				const edge = selector => row.querySelector( selector ).getBoundingClientRect()
				return { name: edge( "[name='store[name]']" ), region: edge( "[name='store[region]']" ), save: edge( ".editable-save" ), cancel: edge( ".editable-cancel" ) }
			} )()
		JS
		assert_equal [ look[ "name" ][ "top" ] ] * 3, [ look[ "region" ][ "top" ], look[ "save" ][ "top" ], look[ "cancel" ][ "top" ] ]
		assert_operator look[ "name" ][ "right" ], :<=, look[ "region" ][ "left" ]
		assert_equal look[ "region" ][ "right" ], look[ "save" ][ "left" ]
		assert_equal look[ "save" ][ "right" ], look[ "cancel" ][ "left" ]
	end

	test "When ✓ is pressed, the store is added once, main lists it, and the row is empty again" do
		type_in :name, "Ningbo Store"
		type_in :region, "East"
		count_submits
		row.click_button "Save"

		assert find( "#main_stores" ).has_link?( "Ningbo Store" )
		assert_equal "", field_in( :name ).value
		assert_equal "", field_in( :region ).value
		assert row.has_no_button?( "Save" )
		assert_equal 1, evaluate_script( "window.submits" )
		assert_equal "East", Store.find_by!( name: "Ningbo Store" ).region
	end

	test "When Enter is pressed in any field of the new row, the store is added" do
		type_in :name, "Suzhou Store"
		field_in( :name ).send_keys :enter

		assert find( "#main_stores" ).has_link?( "Suzhou Store" )

		type_in :name, "Wuxi Store"
		type_in :region, "North"
		field_in( :region ).send_keys :enter

		assert find( "#main_stores" ).has_link?( "Wuxi Store" )
	end

	test "When ✓ is pressed twice, or Enter then ✓, before the answer, the store is added once" do
		count_submits
		[ [ "Ningbo Store", "save.click(); save.click()" ], [ "Wenzhou Store", "name.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Enter', bubbles: true } ) ); save.click()" ] ].each do |store, presses|
			type_in :name, store
			execute_script( "window.submits = 0" )
			stores = Store.count

			execute_script( "const name = document.querySelector( \"#new_store [name='store[name]']\" ); const save = document.querySelector( '#new_store .editable-save' ); #{ presses }" )

			assert find( "#main_stores" ).has_link?( store )
			assert row.has_no_button?( "Save" )
			assert_equal 1, evaluate_script( "window.submits" ), "#{ store } was sent more than once."
			assert_equal stores + 1, Store.count
		end
	end

	test "When the server refuses the new store, the row keeps what was typed and says why under it" do
		type_in :name, "Ningbo Store"
		type_in :region, "Mars"
		row.click_button "Save"

		assert row.has_css?( ".editable-error", text: "Region is not included in the list" )
		assert_equal "Ningbo Store", field_in( :name ).value
		assert_equal "Mars", field_in( :region ).value
		assert_not Store.exists?( name: "Ningbo Store" )
	end

	test "When a refused row is corrected, the store is added, main counts it, and the row is empty again" do
		type_in :name, "Ningbo Store"
		type_in :region, "Mars"
		row.click_button "Save"
		assert row.has_css?( ".editable-error" )

		assert row.has_button?( "Save" )
		type_in :region, "East"
		row.click_button "Save"

		assert find( "#main_stores" ).has_link?( "Ningbo Store" )
		assert find( "#main_count" ).has_text?( "3 stores" )
		assert_equal [ "", "" ], [ field_in( :name ).value, field_in( :region ).value ]
		assert row.has_no_css?( ".editable-error" )
	end

	test "When a refused row is emptied by × or Escape, the reason goes with what was typed" do
		[ -> { row.click_button "Cancel" }, -> { field_in( :name ).send_keys :escape } ].each do |empty|
			type_in :name, "Ningbo Store"
			type_in :region, "Mars"
			row.click_button "Save"
			assert row.has_css?( ".editable-error", text: "Region is not included in the list" )

			empty.call

			assert_equal [ "", "" ], [ field_in( :name ).value, field_in( :region ).value ]
			assert row.has_no_css?( ".editable-error" )
			assert row.has_no_button?( "Save" )
		end
	end

	test "When × or Escape is pressed, the new row is emptied" do
		type_in :name, "Ningbo Store"
		row.click_button "Cancel"

		assert_equal "", field_in( :name ).value
		assert row.has_no_button?( "Save" )

		type_in :region, "East"
		field_in( :region ).send_keys :escape

		assert_equal "", field_in( :region ).value
		assert row.has_no_button?( "Save" )
	end

	test "When the new row is left, or a field opened elsewhere, nothing is added and what was typed stays" do
		type_in :name, "Ningbo Store"
		count_submits
		field_in( :region ).click
		find( "#main .head .title" ).click
		name = find( "##{ dom_id( stores( :hangzhou ), :name ) }" )
		name.hover
		name.click_button "Edit"

		assert_equal "Ningbo Store", field_in( :name ).value
		assert_equal 0, evaluate_script( "window.submits" )
	end

private

	def row
		find( "#new_store" )
	end

	def field_in( attribute )
		row.find( "input[name='store[#{ attribute }]']" )
	end

	def type_in( attribute, text )
		field_in( attribute ).fill_in with: text
	end

	# Counts every request a form of the page sends from now on, in window.submits, as Turbo starts each one.
	def count_submits
		execute_script( "window.submits = 0; document.addEventListener( 'turbo:submit-start', () => window.submits++ )" )
	end
end
