require "test_helper"

class EditableHelperTest < ActionView::TestCase
	tests EditableHelper

	setup do
		@store = stores( :hangzhou )
	end

	test "When the name given is a method of the record that is no attribute, the helper refuses it" do
		[ :destroy, :delete, :save, :touch, :reload, :update, :attributes, :readonly? ].each do |name|
			assert_raises( ArgumentError, "#{ name } was not refused." ) do
				editable @store, name
			end
		end
		assert Store.exists?( @store.id )
	end

	# An association's writer is the model's, but its reader asks the database for related records, which the field would then
	# show; a writer with no reader cannot be read; an operator is no attribute.
	test "When the name given is an association, a name with no reader, or an operator, the helper refuses it" do
		store = store_with_associations

		[ :owner, :branches, :branch_ids, :token, :< ].each do |name|
			assert_raises( ArgumentError, "#{ name } was not refused." ) do
				editable store, name
			end
		end
	end

	# A virtual attribute, such as a key kept in encrypted credentials, is no column, but the model gives it a reader and a
	# writer of its own, so a form can set it.
	test "When the name given is a virtual attribute the model can write, the helper edits it" do
		@store.singleton_class.attr_accessor :api_key
		@store.api_key = "k-1"

		html = editable @store, :api_key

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

	# The fixture store, as a model an app might have: with associations, a writer with no reader, and Comparable's operators.
	def store_with_associations
		model = Class.new( Store ) do
			def self.name = "Store"

			include Comparable
			belongs_to :owner, class_name: "Store", optional: true
			has_many :branches, class_name: "Store", foreign_key: :staff
			attr_writer :token
		end
		model.find( @store.id )
	end
end
