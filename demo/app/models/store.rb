# A store, the record the demo edits inline: a name it must have, notes, a region chosen from a list, and its staff.
class Store < ApplicationRecord
	REGIONS = [ "East", "West", "North", "South" ].freeze

	# What the page renders inline: four to correct, and when it opened, read only.
	editable_attributes :name, :notes, :region, :staff, :created_at

	validates :name, presence: true
	validates :region, inclusion: { in: REGIONS }, allow_blank: true
	validates :staff, numericality: { only_integer: true, greater_than_or_equal_to: 0 }, allow_nil: true
end
