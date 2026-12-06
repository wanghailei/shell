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
end
