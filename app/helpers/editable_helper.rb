# Inline editing: one attribute of a record corrected where it is read, without leaving the page. The helper renders the field
# in its read state, with a pencil that shows while the pointer is over it; the "editable" Stimulus controller does the rest.
#
#   <%= editable store, :name %>
#   <%= editable store, :notes, type: :textarea %>
#   <%= editable store, :region, type: :select, choices: [ "East", "West" ] %>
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
		relation_lookup: :relation_lookup
	}.freeze

	STRICT_TYPES_ENV = "STRICT_INLINE_EDITOR_TYPES".freeze

	# The name a virtual attribute can have: a plain method name, with no operator or ? or ! in it.
	VIRTUAL_ATTRIBUTE_NAME = /\A[a-z_][a-z0-9_]*\z/i

	# record: the model; attribute: the one it edits; type: one of EDITABLE_TYPE_ALIASES' names, :text by default.
	# Options: placeholder (shown when the value is blank), text (shown instead of the value), editable: false (read only),
	# editing: true (opens in its edit state), url (where the form goes, the record's own path by default), choices and
	# selected_value (select), choices, selected_values and placeholder_when_blank (multi_select), param_name (the form
	# param, record[attribute] by default), and step, min and max (numeric).
	def editable( record, attribute, type: :text, placeholder: nil, **options )
		return unless record

		refuse_unless_attribute( record, attribute )

		render "shell/editable",
			record: record,
			attribute: attribute.to_sym,
			type: normalise_editable_type( type ),
			editable: options.fetch( :editable, true ) != false,
			editing: options.fetch( :editing, false ) || record.errors[ attribute ].any?,
			text: editable_display_text( record, attribute, text: options[ :text ], placeholder: placeholder ),
			choices: Array( options[ :choices ] ),
			selected_value: options.fetch( :selected_value ) { record.public_send( attribute ) },
			selected_values: options.fetch( :selected_values ) { record.public_send( attribute ) },
			param_name: options[ :param_name ] || "#{ record.model_name.param_key }[#{ attribute }]",
			placeholder_when_blank: options[ :placeholder_when_blank ] || placeholder || "",
			url: options[ :url ],
			numeric_options: options.slice( :step, :min, :max ),
			dom_id: dom_id( record, attribute )
	end

private

	# Why: the update stream names the field from the request (editable_attribute), and the helper reads the field by sending
	# its name to the record; a name that is no attribute, such as destroy, is refused before anything is sent. A virtual
	# attribute, such as a key kept in encrypted credentials, is no column but is the model's own to write, so it is edited.
	def refuse_unless_attribute( record, attribute )
		return unless record.respond_to?( :has_attribute? )
		return if record.has_attribute?( attribute )
		return if virtual_attribute?( record, attribute )

		raise ArgumentError, "#{ record.model_name.human } has no attribute '#{ attribute }' to edit inline: a field edits a column, or a virtual attribute the model reads and writes itself."
	end

	# Whether the name is a virtual attribute: a plain name the model gives a reader and a writer of its own. A method that does
	# something, such as destroy, has no writer; a name with a writer and no reader cannot be shown; and an operator, such as
	# Comparable's <, only looks as if it had one (<=).
	def virtual_attribute?( record, attribute )
		return false unless defined?( ::ActiveRecord::Base ) && attribute.to_s.match?( VIRTUAL_ATTRIBUTE_NAME )

		writer = "#{ attribute }="
		return false unless record.respond_to?( attribute ) && record.respond_to?( writer )

		!shared_writers( record ).include?( record.public_method( writer ).owner )
	end

	# Where the writers are kept that are not the model's own attributes: in what every Active Record shares, such as
	# attributes=, and in each model's generated association methods, whose readers fetch related records (belongs_to,
	# has_many and its _ids, and Active Storage's attachments) for the field to show.
	def shared_writers( record )
		models = record.class.ancestors.select do |ancestor|
			ancestor.is_a?( Class ) && ancestor < ::ActiveRecord::Base
		end
		::ActiveRecord::Base.ancestors + models.map( &:generated_association_methods )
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
		return record.attribute_in_database( attribute ) if record.errors[ attribute ].any? && record.respond_to?( :attribute_in_database )

		record.public_send( attribute )
	end
end
