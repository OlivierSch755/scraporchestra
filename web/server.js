const {createServer} = require ("http");
const path = require ("node:path");

const express = require("express");
const { WebSocketServer, WebSocket } = require("ws"); 

const engine_controller = require( "./controllers/engine.js" );
const project_controller = require( "./controllers/project.js" );
const components_controller = require( "./controllers/components.js" );

const { WsClientMessage } = require("./ws_client_msg.js");


const {ScrapOrchestraError} = require("../lib/errors.js");


const options_template = {
	log_requests : true,
	log_ws_connections : true,
	log_app_errors : true,
	log_unexpected_errors : true,
	port : 3000
}

async function startWebAppServer( application, options = options_template ){
	
	options = {
		...options_template,
		...options,
	};

	const app = express();
	const server = createServer(app);
	const wss = new WebSocketServer({ server });
	
	try{
		wss.on('connection', function connection(ws, req) {
			const url = new URL(req.url, "ws://base.url");
			const { pathname } = url;
			
			ws.context = {pathname}
			if(options.log_ws_connections){ 
				ws.once("close", ()=>console.log("ws disconnected") );
				console.log("ws connected", pathname );
			}
			
			if(pathname === "/ws"){
				console.log("sending snapshot")
				wssSend( ws,  {
					notif : "engine.snapshot",
					data : application.engine
				});
			}
			
			ws.on('message', (rawMessage, isBinary) => {
				if (isBinary) return;
				try {
					const message = WsClientMessage.fromJsonString(rawMessage)
					if(!message) return;
					wss.emit('client-message-' + message.target, {
						message,
						client : ws 
					});
				} catch (err) {
					console.warn("Error happened while handling client WS message", err);
				}
			});
			
		});
		
		application.web = { 
			server, 
			wss, 
			wssBroadcast : wssBroadcast.bind(wss), 
		}
		
		if(options.log_requests){
			app.use( ( req, res, next ) => {
				console.log("http req", req.originalUrl)
				next();
			});
		}
		
		app.use(express.json());
		
		app.use( '/projects', project_controller( application, wss ) );
		app.use( '/engine', engine_controller( application, wss ) );

		// this one does directory listing, hence await
		const components_ctrler = await components_controller( application, wss );
		app.use( '/components', components_ctrler );

		app.use( express.static(__dirname + '/public') );		
		
		// Express error handler
		app.use((err, req, res, next) => {
			if (res.headersSent) {
				return next(err);
			}

			let status = 500;
			let message = "Internal server error";

			if (err instanceof ScrapOrchestraError) {
				if (options.log_app_errors) {
					console.error("Application error:");
					console.dir(err, { depth: null });
				}

				message = err.message;

				switch (err.code) {
					case "INVALID_ARGUMENT":
						status = 400;
						break;

					case "ALREADY_EXISTS":
					case "BUSY":
					case "NOT_INITIALIZED":
						status = 409;
						break;

					case "NOT_FOUND":
						status = 404;
						break;

					case "FAILED":
						status = 500;
						break;

					default:
						// Unknown application code
						status = 500;
						message = "Internal server error";
						break;
				}
			} else {
				// Unexpected programming or infrastructure error
				if (options.log_unexpected_errors) {
					console.error("Unexpected error:");
					console.dir(err, { depth: null });
				}
			}

			res.status(status).send(message);
		});
		
		
		await new Promise((resolve, reject) => {
			server.once("error", reject);
			server.listen(options.port, resolve);
		});

		const close = async function() {
			// Close connected WebSocket clients first.
			for (const client of wss.clients) {
				client.terminate();
			}

			// Stop accepting WebSocket connections.
			await new Promise((resolve, reject) => {
				wss.close(err => err ? reject(err) : resolve());
			});

			// Close the HTTP server.
			if (server.listening) {
				await new Promise((resolve, reject) => {
					server.close(err => err ? reject(err) : resolve());
				});
			}
		  }

		return { 
			app, 
			server, 
			wss, 
			close
		};
		
	}
	catch (err) {
		for (const client of wss.clients) {
			client.terminate();
		}

		wss.close();

		if (server.listening) {
			server.close();
		}

		throw err;
	}
}

function wssBroadcast( notification_type ,data, options = undefined){
	const message = {
		notif : notification_type,
		data
	}
	this.clients.forEach( client => {
		wssSend(client, message, options);
	});
}

function wssSend(client, message, options = undefined ){
	if (client.readyState === WebSocket.OPEN ){
		client.send(JSON.stringify(message), options);
	}
}

module.exports = { startWebAppServer };


