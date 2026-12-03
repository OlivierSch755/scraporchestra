const express = require("express");
const path = require ("node:path");
const {ComponentWebController} = require("web/component_controller_class");

const public_path = path.resolve( __dirname, "public" )
const editor_public_path = path.resolve( __dirname, "..", "editor", "public" )

class PlayGround extends ComponentWebController {
	
	initRouter(){

		// using this.instance without any error handling
		// is relatively safe because error middleware after 
		// us know how to deal with Component.geInstanceByName(...) errors.

		const { engine, web, Dispatcher } = this.application;
		const router = this.router;

		web.wss.on("client-message-web_playground" , ({message, client})=>{
			this.instance.handleWsCommands(message.data)
		})


		
	}
	
}



module.exports = PlayGround;