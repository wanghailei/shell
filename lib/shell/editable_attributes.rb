# Which of a model's attributes the editable helper may render and save inline. The field's name comes back from the request,
# so the model names them, and the helper sends the record no other name, however the record would answer it: a column it
# does not name, a method such as destroy, an association. The engine gives every Active Record model the macro.
#
#   class Store < ApplicationRecord
#   	editable_attributes :name, :notes, :region, :staff
#   end
module Shell
	module EditableAttributes
		extend ActiveSupport::Concern

		included do
			class_attribute :editable_attribute_names, instance_accessor: false, default: [].freeze
		end

		class_methods do
			# Adds to the names the model inherits; a subclass's names are its own, and its parent gains none of them.
			def editable_attributes( *names )
				self.editable_attribute_names = ( editable_attribute_names + names.map( &:to_s ) ).uniq.freeze
			end

			def editable_attribute?( name )
				editable_attribute_names.include?( name.to_s )
			end
		end
	end
end
