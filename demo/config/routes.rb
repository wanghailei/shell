Rails.application.routes.draw do
	root "pages#show"
	resources :stores, only: [ :show, :create, :update ] do
		get :details, on: :member
	end
end
