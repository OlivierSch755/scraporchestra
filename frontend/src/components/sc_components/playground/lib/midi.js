

/* 
	Define SelectValues as an Object with 16 entries. 
		Keys are 1-indexed channels number
		Values are 0-indexed channels number
		
	We use this to show human-readable channel number to user 
	while keeping the machine-readable value underneath
*/
export const MidiSelectValues = Object.fromEntries( Array.from({ length: 16 }, (_, i) => ([(i+1), i]) )  )
// Add OMNI mode key with value 17
MidiSelectValues.OMNI = Object.keys(MidiSelectValues).length + 1 ;

export function midiSelectValueToKey(val){
	return Object.entries( MidiSelectValues ).find( ([key,value])=> value === val )?.[0] ?? null;
}


class MidiChannel{
	constructor(channel = 0){
		if(channel < 0 && channel > MidiChannel.OMNI){
			throw new TypeError("Invalid channel number");
		}
		this.value = channel;
	}
	toString(){
		return this.value;
	}
	toJSON(){
		return this.value;
	}
}

class Midi128Val{
	constructor(value = 0){
		if(value < 0 && value > 127){
			throw new TypeError("Invalid value, should be between 0 and 127")
		}
		this.value = value;
	}
	toString(){
		return this.value;
	}
	toJSON(){
		return this.value;
	}
}

export class MidiNoteAction{
	constructor( 
		channel = 9, 
		pitch = 36,
		velocity = 80,
	){
		this.channel = new MidiChannel(channel)
		this.pitch = new Midi128Val(pitch)
		this.velocity = new Midi128Val(velocity)
	}
	
	getTriggerBuffer(){
		const {pitch : p, channel : c, velocity : v} = this;
		return {
			c: WsCodes.NOTE_ON,		// command
			a: { 					// arguments
				p,
				c,
				v 
			}	
		}
	}
	
	getReleaseBuffer(){
		const {pitch : p, channel : c} = this;
		return {
			c: WsCodes.NOTE_OFF,	// command
			a: { 					// arguments
				p,
				c 
			}	
		}
	}
}