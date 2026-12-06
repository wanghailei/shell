Rails.application.routes.draw do
	root "pages#show"
	resources :stores, only: :update
end
