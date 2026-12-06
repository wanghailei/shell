require "test_helper"

class StoresControllerTest < ActionDispatch::IntegrationTest
	# The field a save renders again is named by the request; a name that is no attribute of the record, such as a method
	# that deletes it, is refused before anything calls it.
	test "When a save names a method that is no attribute, the method does not run" do
		store = stores( :hangzhou )

		assert_raises( ActionView::Template::Error ) do
			patch store_path( store, format: :turbo_stream ), params: { store: { name: "Renamed" }, editable_attribute: "destroy", editable_type: "text" }
		end
		assert Store.exists?( store.id )
	end

	# Shell 0.9.0: main's new row.
	test "When the new row's store is refused, the answer is 422, and the row drawn again says why" do
		post stores_path( format: :turbo_stream ), params: { store: { name: "Ningbo Store", region: "Mars" } }

		assert_response :unprocessable_entity
		assert_includes response.body, %(<turbo-stream action="replace" target="new_store">)
		assert_includes response.body, "Region is not included in the list"
		assert_not Store.exists?( name: "Ningbo Store" )
	end

	test "When the new row's store is added, it is the only store made, from the attributes the row may send" do
		assert_difference -> { Store.count }, 1 do
			post stores_path( format: :turbo_stream ), params: { store: { name: "Ningbo Store", region: "East", staff: 99 } }
		end

		assert_response :success
		assert_nil Store.find_by!( name: "Ningbo Store" ).staff
	end
end
