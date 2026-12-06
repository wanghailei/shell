# Inline editing: one attribute of a record corrected where it is read, without leaving the page. The helper renders the field
# in its read state, with a pencil that shows while the pointer is over it; the "editable" Stimulus controller does the rest.
#
#   <%= editable store, :name %>
#   <%= editable store, :notes, type: :textarea %>
#   <%= editable store, :region, type: :select, choices: [ "East", "West" ] %>
#   <%= editable store, :drawing, type: :file, accept: ".pdf,.png" %>
#
# The model declares each name the helper renders, read only or not: editable_attributes :name, :notes, :region.
#
# A save submits the record's form with two more params, editable_attribute and editable_type, so the app's update stream
# renders the field again, from the same partial the page renders it with, so it keeps its type, choices and placeholder:
#
#   <%= turbo_stream.replace dom_id( @store, params[ :editable_attribute ] ) do %>
#     <%= render "stores/field", store: @store, attribute: params[ :editable_attribute ] %>
#   <% end %>
#
# A record whose attribute has an error renders the field still being edited, with the error under it.
module EditableHelper
	# Why: one typed-editor contract, which callers may name in several spellings.
	EDITABLE_TYPE_ALIASES = {
		text: :text,
		textarea: :textarea,
		select: :select,
		dropdown: :select,
		multi_select: :multi_select,
		multiselect: :multi_select,
		date_selector: :date_selector,
		date: :date_selector,
		numeric: :numeric,
		number: :numeric,
		file: :file,
		relation_lookup: :relation_lookup
	}.freeze

	STRICT_TYPES_ENV = "STRICT_INLINE_EDITOR_TYPES".freeze

	# record: the model; attribute: the one it edits; type: one of EDITABLE_TYPE_ALIASES' names, :text by default.
	# Options: placeholder (shown when the value is blank, read, and in an empty text, textarea or numeric field), text (shown
	# instead of the value), editable: false (read only), editing: true (opens in its edit state), url (where the form goes,
	# the record's own path by default), choices and selected_value (select), choices, selected_values and
	# placeholder_when_blank (multi_select), param_name (the form param, record[attribute] by default), step, min and max
	# (numeric), and accept (file: the kinds the field asks for, such as ".pdf,.png", which the model checks again, since a
	# file dropped is not held to them).
	def editable( record, attribute, type: :text, placeholder: nil, **options )
		return unless record

		refuse_unless_declared( record, attribute )

		render "shell/editable",
			record: record,
			attribute: attribute.to_sym,
			type: normalise_editable_type( type ),
			editable: options.fetch( :editable, true ) != false,
			editing: options.fetch( :editing, false ) || record.errors[ attribute ].any?,
			text: editable_display_text( record, attribute, text: options[ :text ], placeholder: placeholder ),
			placeholder: placeholder,
			choices: Array( options[ :choices ] ),
			selected_value: options.fetch( :selected_value ) { record.public_send( attribute ) },
			selected_values: options.fetch( :selected_values ) { record.public_send( attribute ) },
			param_name: options[ :param_name ] || "#{ record.model_name.param_key }[#{ attribute }]",
			placeholder_when_blank: options[ :placeholder_when_blank ] || placeholder || "",
			url: options[ :url ],
			numeric_options: options.slice( :step, :min, :max ),
			accept: options[ :accept ],
			dom_id: dom_id( record, attribute )
	end

	# A new record made on one line, at the end of a list: a text field for each attribute, side by side, then one ✓ and one ×.
	# ✓ shows once anything is typed and POSTs the record's form to url; × or Escape empties the row; leaving it keeps what
	# was typed. model: the class, or the record the server refused, drawn again with what was typed and the reasons under the
	# row. placeholders: each field's, its attribute's human name by default. The row's id is dom_id( model ), such as
	# "new_category", which the app's create stream replaces, with a fresh row on success, as it appends the new record:
	#
	#   <%= editable_new Category, [ :letter, :name ], url: categories_path %>
	def editable_new( model, attributes, url:, placeholders: {} )
		record = model.is_a?( Class ) ? model.new : model
		attributes = attributes.map( &:to_sym )
		attributes.each do
			refuse_unless_declared( record, it )
		end

		render "shell/editable_new",
			record: record,
			attributes: attributes,
			url: url,
			placeholders: editable_new_placeholders( record.class, attributes, placeholders.symbolize_keys ),
			dom_id: dom_id( record.class )
	end

private

	# Why: the update stream names the field from the request (editable_attribute), and the helper reads the field by sending
	# its name to the record; only a name the model declares with editable_attributes is sent, and any other is refused before
	# the record is asked for anything (Shell::EditableAttributes).
	def refuse_unless_declared( record, attribute )
		model = record.class
		return if model.respond_to?( :editable_attribute? ) && model.editable_attribute?( attribute )

		raise ArgumentError, "#{ model.name || model } does not declare '#{ attribute }' editable inline (editable_attributes in the model)."
	end

	# Why: a new row's fields have no label beside them, so each says what it asks for while empty.
	def editable_new_placeholders( model, attributes, given )
		attributes.index_with do
			given.fetch( it ) do
				model.human_attribute_name( it )
			end
		end
	end

	def normalise_editable_type( raw_type )
		normalised = EDITABLE_TYPE_ALIASES[ raw_type.to_s.strip.tr( "-", "_" ).to_sym ]
		return normalised if normalised

		message = "Unknown inline editor type '#{ raw_type }'. The types are #{ EDITABLE_TYPE_ALIASES.values.uniq.join( ", " ) }; it is shown as text."
		raise ArgumentError, message if strict_inline_editor_types?

		Rails.logger.warn message
		:text
	end

	def strict_inline_editor_types?
		( Rails.env.development? || Rails.env.test? ) && ENV[ STRICT_TYPES_ENV ] == "true"
	end

	def editable_display_text( record, attribute, text:, placeholder: )
		return text unless text.nil?

		editable_saved_value( record, attribute ).presence || placeholder || "…"
	end

	# Why: a field whose value was refused reads, once it is closed, as the value that is saved, not the one refused.
	def editable_saved_value( record, attribute )
		value = record.public_send( attribute )
		return editable_saved_file_name( record, attribute, value ) if value.respond_to?( :attached? )
		return record.attribute_in_database( attribute ) if record.errors[ attribute ].any? && record.respond_to?( :attribute_in_database )

		value
	end

	# Why: an attachment reads as its file's name. One the server refused is in the record but not saved, and the database
	# has no earlier value to ask for, so the saved record is read again for the file it keeps.
	def editable_saved_file_name( record, attribute, file )
		file = record.class.find( record.id ).public_send( attribute ) if record.errors[ attribute ].any? && record.persisted?
		file.filename.to_s if file.attached?
	end
end
