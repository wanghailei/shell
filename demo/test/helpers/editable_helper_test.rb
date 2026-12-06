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

	# Shell 0.8.0: the placeholder showed only while the field was read, and an emptied field asked for nothing (Space).
	test "When a placeholder is given, a text, textarea or numeric field shows it while empty" do
		[ [ :name, :text, "input" ], [ :notes, :textarea, "textarea" ], [ :staff, :numeric, "input" ] ].each do |attribute, type, tag|
			html = editable @store, attribute, type: type, placeholder: "Not given"

			assert_match %r{<#{ tag }[^>]+placeholder="Not given"}, html, "#{ type } has no placeholder."
		end
	end

	# Shell 0.8.0: a file, as an attachment is.
	test "When a field is a file, its form sends files, and its field takes the kinds it accepts" do
		html = editable @store, :drawing, type: :file, accept: ".pdf,.png"

		assert_includes html, %(name="editable_type" value="file")
		assert_match %r{<form[^>]+enctype="multipart/form-data"}, html
		assert_match %r{<input[^>]+type="file"[^>]+accept="\.pdf,\.png"|<input[^>]+accept="\.pdf,\.png"[^>]+type="file"}, html
		assert_includes html, %(name="store[drawing]")
	end

	test "When a file field has no file, it reads as its placeholder, and with one, as the file's name" do
		assert_includes editable( @store, :drawing, type: :file, placeholder: "No drawing yet" ), %(<span class="editable-value">No drawing yet</span>)

		@store.drawing.attach( io: StringIO.new( "%PDF-1.4" ), filename: "plan.pdf", content_type: "application/pdf" )

		assert_includes editable( @store, :drawing, type: :file ), %(<span class="editable-value">plan.pdf</span>)
	end

	test "When a file the server refused is in the record, the field reads as the file saved before it" do
		@store.drawing.attach( io: StringIO.new( "%PDF-1.4" ), filename: "plan.pdf", content_type: "application/pdf" )
		@store.drawing = { io: StringIO.new( "text" ), filename: "notes.txt", content_type: "text/plain" }
		assert_not @store.valid?

		html = editable @store, :drawing, type: :file

		assert_includes html, %(<span class="editable-value">plan.pdf</span>)
	end

	# Shell 0.9.0: a new record, made on one line, as Space's 组件库 adds a category.
	test "When a new row is drawn, it posts a field for each attribute to the url, with one ✓ and one × after them" do
		html = editable_new Store, [ :name, :region ], url: "/stores"

		assert_includes html, %(id="new_store")
		assert_match %r{<form[^>]+action="/stores"[^>]+method="post"|<form[^>]+method="post"[^>]+action="/stores"}, html
		assert_not_includes html, %(name="_method")
		assert_match %r{<input[^>]+name="store\[name\]"}, html
		assert_match %r{<input[^>]+name="store\[region\]"}, html
		assert_equal 1, html.scan( "editable-save" ).size
		assert_equal 1, html.scan( "editable-cancel" ).size
		assert_operator html.index( "store[region]" ), :<, html.index( "editable-save" )
	end

	test "When a new row names an attribute the model does not declare, the helper refuses it" do
		assert_raises( ArgumentError ) do
			editable_new Store, [ :name, :destroy ], url: "/stores"
		end
	end

	test "When a new row is drawn again for a record the server refused, it keeps what was typed and says why under the row" do
		store = Store.new( name: "Ningbo Store", region: "Mars" )
		store.validate

		html = editable_new store, [ :name, :region ], url: "/stores"

		assert_match %r{<input[^>]+value="Mars"}, html
		assert_includes html, %(<div class="editable-error" data-editable-target="error">Region is not included in the list</div>)
	end

	test "When a new row is given placeholders, each field shows its own, and otherwise its attribute's name" do
		html = editable_new Store, [ :name, :region ], url: "/stores", placeholders: { name: "New store" }

		assert_match %r{<input[^>]+placeholder="New store"[^>]+name="store\[name\]"|<input[^>]+name="store\[name\]"[^>]+placeholder="New store"}, html
		assert_match %r{<input[^>]+placeholder="Region"[^>]+name="store\[region\]"|<input[^>]+name="store\[region\]"[^>]+placeholder="Region"}, html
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
