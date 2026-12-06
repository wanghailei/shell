# A store: shown in side's frame, its details in more's, made new by the primary button, and saved one attribute at a time by
# an inline field, whose update.turbo_stream.erb renders the field and the notice.
class StoresController < ApplicationController
	def show
		@store = Store.find( params[ :id ] )
	end

	def details
		@store = Store.find( params[ :id ] )
	end

	# A new store opens the page again with it in side, so main's list holds it too.
	def create
		store = Store.create!( name: "New store #{ Store.count + 1 }" )
		redirect_to root_path( store: store )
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

	def store_params
		params.expect( store: [ :name, :notes, :region, :staff, :drawing ] )
	end
end
