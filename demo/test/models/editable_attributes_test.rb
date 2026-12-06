require "test_helper"

# Shell 0.6.0: a model names the attributes that may be edited inline, with editable_attributes, which the engine gives every
# Active Record model.
class EditableAttributesTest < ActiveSupport::TestCase
	test "When a model declares its attributes editable inline, it answers for those and no others" do
		assert Store.editable_attribute?( :name )
		assert Store.editable_attribute?( "staff" )
		assert_not Store.editable_attribute?( :updated_at )
	end

	test "When a subclass declares more, it keeps its parent's names, and the parent gains none" do
		subclass = Class.new( Store ) do
			editable_attributes :api_key
		end

		assert subclass.editable_attribute?( :name )
		assert subclass.editable_attribute?( :api_key )
		assert_not Store.editable_attribute?( :api_key )
	end
end
