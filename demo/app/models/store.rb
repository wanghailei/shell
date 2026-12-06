# A store, the record the demo edits inline: a name it must have, notes, a region chosen from a list, its staff, and its
# drawing, a file.
class Store < ApplicationRecord
	REGIONS = [ "East", "West", "North", "South" ].freeze
	DRAWING_TYPES = [ "application/pdf", "image/png", "image/jpeg" ].freeze

	has_one_attached :drawing

	# What the page renders inline: five to correct, and when it opened, read only.
	editable_attributes :name, :notes, :region, :staff, :drawing, :created_at

	validates :name, presence: true
	validates :region, inclusion: { in: REGIONS }, allow_blank: true
	validates :staff, numericality: { only_integer: true, greater_than_or_equal_to: 0 }, allow_nil: true
	validate :drawing_is_a_pdf_or_picture

private

	# The field asks for these kinds (accept), but a file dropped or chosen otherwise is checked here, where it is refused.
	def drawing_is_a_pdf_or_picture
		return unless drawing.attached?
		return if DRAWING_TYPES.include?( drawing.content_type )

		errors.add( :drawing, "can only be a PDF, PNG or JPG" )
	end
end
