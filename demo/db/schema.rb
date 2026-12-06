ActiveRecord::Schema[ 8.1 ].define do
	create_table :stores do |table|
		table.string :name, null: false
		table.text :notes
		table.string :region
		table.integer :staff
		table.timestamps
	end

	# Active Storage's own tables, as its install writes them: a store's drawing is one of its attachments.
	create_table :active_storage_blobs do |table|
		table.string :key, null: false
		table.string :filename, null: false
		table.string :content_type
		table.text :metadata
		table.string :service_name, null: false
		table.bigint :byte_size, null: false
		table.string :checksum
		table.datetime :created_at, null: false
		table.index [ :key ], unique: true
	end

	create_table :active_storage_attachments do |table|
		table.string :name, null: false
		table.references :record, null: false, polymorphic: true, index: false
		table.references :blob, null: false
		table.datetime :created_at, null: false
		table.index [ :record_type, :record_id, :name, :blob_id ], name: :index_active_storage_attachments_uniqueness, unique: true
	end

	create_table :active_storage_variant_records do |table|
		table.belongs_to :blob, null: false, index: false
		table.string :variation_digest, null: false
		table.index [ :blob_id, :variation_digest ], name: :index_active_storage_variant_records_uniqueness, unique: true
	end

	add_foreign_key :active_storage_attachments, :active_storage_blobs, column: :blob_id
	add_foreign_key :active_storage_variant_records, :active_storage_blobs, column: :blob_id
end
