const {ResourceState} = require("engine/states");
const {Component} = require("engine/component");
const {ComponentNotProperlyClosedError, ComponentGenericError} = require("engine/component/errors");

const WsCodes = require("./ws_codes.json");

const midi = require('@julusian/midi');

class WebPlayground extends Component{
	
	static has_web_controller = true;
	
	static get_default_config =()=> ( {} );
	
	constructor( config, project, name ){
		super(project, config, "web_playground"); 
		this.config = config;
		this.midi_output = null;
	}

	async initialize(){
		this.state = ResourceState.LOADING;
		this.midi_output = new midi.Output();
		this.midi_output.openVirtualPort("Web playground");
		this.state = ResourceState.READY;
	}

	async close(){
		this.state = ResourceState.CLOSING;
		if(this.midi_output){
			this.midi_output.closePort();
			this.midi_output.destroy();
			this.midi_output = null;
		}
		this.state = ResourceState.CLOSED;
	}
	
	assertComponentInitialized(){
		if(!this.midi_output ||this.state !== ResourceState.READY){
			throw new ComponentGenericError("NOT_INITIALIZED", "Virtual MIDI output is not initialized");
		}
	}
	
	handleWsCommands(commands){
		this.assertComponentInitialized();
		for(let command of commands){
			
			const args = command.a;
			
			switch(command.c){
				case WsCodes.NOTE_ON : 
					this.sendNoteOn(args.c, args.p, args.v);
				break;
				
				case WsCodes.NOTE_OFF : 
					this.sendNoteOn(args.c, args.p);
				break;
				
				default: 
					console.warn("unknown command", command )
				
			}
		}
	}

	sendNoteOn( channel, pitch, velocity ){
		console.log("send note on", ...arguments)
		this.midi_output.sendMessage([
			midi.Constants.Messages.NOTE_ON + channel,
			pitch,
			velocity
		])
	}
	
	sendNoteOff( channel, pitch ){
		this.midi_output.sendMessage([
			midi.Constants.Messages.NOTE_OFF + channel,
			pitch,
			0
		])
	}
	
	
	async saveProjectSession(){}
	
	// This is what we expose to clients as a snapshot
	toJSON(){
		const data = super.toJSON();
		return data;
	}
	
}



module.exports = WebPlayground;