ActiveRecord::Schema[ 8.1 ].define do
	create_table :stores do |table|
		table.string :name, null: false
		table.text :notes
		table.string :region
		table.integer :staff
		table.timestamps
	end
end
