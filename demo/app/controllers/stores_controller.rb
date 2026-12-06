# A store: shown in side's frame, its details in more's, made new by the primary button or main's new row, and saved one
# attribute at a time by an inline field, whose update.turbo_stream.erb renders the field and the notice.
class StoresController < ApplicationController
	def show
		@store = Store.find( params[ :id ] )
	end

	def details
		@store = Store.find( params[ :id ] )
	end

	# Main's new row sends what was typed, and create.turbo_stream.erb adds the store to main's list, or says under the row why
	# it was refused. The primary button sends nothing, and makes a store that opens in side.
	def create
		return create_untitled unless params.key?( :store )

		@store = Store.new( params.expect( store: [ :name, :region ] ) )
		if @store.save
			respond_to do |format|
				format.turbo_stream
				format.html { redirect_to root_path( store: @store ) }
			end
		else
			respond_to do |format|
				format.turbo_stream { render :create, status: :unprocessable_entity }
				format.html { redirect_to root_path }
			end
		end
	end

	def update
		@store = Store.find( params[ :id ] )
		if @store.update( store_params )
			respond_to do |format|
				format.turbo_stream
				format.html { redirect_to root_path }
			end
		else
			respond_to do |format|
				format.turbo_stream { render :update, status: :unprocessable_entity }
				format.html { redirect_to root_path }
			end
		end
	end

private

	# A store named by its number opens the page again with it in side, so main's list holds it too.
	def create_untitled
		store = Store.create!( name: "New store #{ Store.count + 1 }" )
		redirect_to root_path( store: store )
	end

	def store_params
		params.expect( store: [ :name, :notes, :region, :staff, :drawing ] )
	end
end
