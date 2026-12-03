import {MidiNoteAction} from "./midi.js";

export const TYPES = {
	MIDI_NOTE : 0,
	OSC : 1
}

export function typeValueToKey(val){
	return Object.entries( TYPES ).find( ([key,value])=> value === val )?.[0] ?? null;
}

export class PlaygroundUiElement{
	static id = 0;
	constructor(name = "empty"){
		this.name = name;
		this.actions = [];
		this.id = PlaygroundUiElement.id++;
	}
	
	triggerAction(){
		const buffer = this.actions.map( ({action}) => action.getTriggerBuffer() )
		return buffer;
	}
	
	releaseAction(){
		const buffer = this.actions.map( ({action}) => action.getReleaseBuffer() )
		return buffer;
	}
	
	update(properties) {
		Object.assign(this, properties);
	}
}

export class UiAction{
	static id = 0;
	constructor( type = TYPES.MIDI_NOTE ){
		this.updateActionType(type);
		this.id = UiAction.id++;
	}
	updateActionType(type){
		this.type = type;
		this.action = null;
		switch(type){
			case TYPES.MIDI_NOTE : {
				this.action = new MidiNoteAction();
				break;
			}
			default :{ 
				this.type = null;
				throw new TypeError("Unknown action type: " + type);
			}
		}
	}
}