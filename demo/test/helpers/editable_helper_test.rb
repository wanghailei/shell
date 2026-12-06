require "test_helper"

class EditableHelperTest < ActionView::TestCase
	tests EditableHelper

	setup do
		@store = stores( :hangzhou )
	end

	# The field's name comes back from the request, so the model names what may be edited inline (editable_attributes), and
	# nothing else is sent to the record, a column or a method alike.
	test "When the model does not declare a name editable inline, the helper refuses it, even a column" do
		[ :updated_at, :id, :destroy, :delete, :save, :touch, :reload, :update, :attributes ].each do |name|
			assert_raises( ArgumentError, "#{ name } was not refused." ) do
				editable @store, name
			end
		end
		assert Store.exists?( @store.id )
	end

	# A virtual attribute, such as a key kept in encrypted credentials, is no column; the model gives it a reader and a writer,
	# and declares it.
	test "When the model declares a virtual attribute editable inline, the helper edits it" do
		store = store_declaring( :api_key ) do
			attr_accessor :api_key
		end
		store.api_key = "k-1"

		html = editable store, :api_key

		assert_includes html, %(name="store[api_key]")
		assert_includes html, "k-1"
	end

	test "When a type is named by one of its other names, the field carries its own name" do
		html = editable @store, :created_at, type: "date-selector"

		assert_includes html, %(name="editable_type" value="date_selector")
	end

	test "When a type is unknown, the field is a text field" do
		html = editable @store, :name, type: "unexpected-widget"

		assert_includes html, %(name="editable_type" value="text")
	end

	test "When no param name is given, the field submits the record's param for its attribute" do
		html = editable @store, :name

		assert_includes html, %(name="store[name]")
	end

	test "When a field is read, its form is hidden until the pencil opens it" do
		html = editable @store, :name

		assert_match %r{<form[^>]+hidden="hidden"}, html
		assert_no_match %r{class="editable-read"[^>]*hidden}, html
	end

	test "When a field may not be edited, it has no pencil and no form" do
		html = editable @store, :name, editable: false

		assert_includes html, "editable--readonly"
		assert_not_includes html, "editable-edit"
		assert_not_includes html, "<form"
	end

	test "When the attribute has an error, the field opens being edited, and its value read is the saved one" do
		@store.name = ""
		@store.validate

		html = editable @store, :name

		assert_includes html, %(data-editable-editing-value="true")
		assert_includes html, %(<span class="editable-value">Hangzhou Store</span>)
	end

	test "When a multi-select is given its choices, it marks the chosen ones and names its param" do
		html = editable @store, :region, type: :multi_select, choices: [ [ "East", "E" ], [ "West", "W" ] ], selected_values: [ "W" ], param_name: "store[regions][]"

		assert_includes html, %(data-param-name="store[regions][]")
		assert_includes html, %(data-param-mode="array")
		assert_includes html, %(<cds-multi-select-item value="W" selected>West</cds-multi-select-item>)
	end

private

	# The fixture store, as a model that declares more names editable inline than Store does, and defines what the block gives.
	def store_declaring( *names, &definitions )
		model = Class.new( Store ) do
			def self.name = "Store"
		end
		model.class_eval( &definitions ) if definitions
		model.editable_attributes( *names )
		model.find( @store.id )
	end
end
