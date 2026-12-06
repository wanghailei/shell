# The demo's one page: the frame, with the stores in main and the first of them in side, each of its fields edited inline.
class PagesController < ApplicationController
	def show
		@stores = Store.order( :name )
		@store = @stores.first!
	end
end
