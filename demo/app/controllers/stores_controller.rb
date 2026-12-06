# Saves one store attribute an inline field changed; update.turbo_stream.erb renders the field and the notice.
class StoresController < ApplicationController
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
		params.expect( store: [ :name, :notes, :region, :staff ] )
	end
end
