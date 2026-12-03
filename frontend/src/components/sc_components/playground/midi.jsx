import { memo, useState, useEffect, useId } from 'react';
import { MidiNoteAction, MidiSelectValues , midiSelectValueToKey } from "./lib/midi.js";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

// MIDI Channel picker (uncontrolled)
function ChannelPicker({channel, onChange}){
	const channel_name = midiSelectValueToKey( channel ) || "?";
	const chan_input_id = useId();
	return (
		<Field>
			<FieldContent>
				<FieldLabel htmlFor={chan_input_id}>
					Channel
				</FieldLabel>
				<Combobox 
					items={Object.keys( MidiSelectValues )}
					defaultValue={channel_name}
					onValueChange={ val => onChange(MidiSelectValues[val]) }
				>
					<ComboboxInput id={chan_input_id} aria-label="MIDI channel" placeholder="Channel" required/>
					<ComboboxContent>
						<ComboboxList>
							{(item) => (
								<ComboboxItem key={item} value={item}>
									{item}
								</ComboboxItem>
							)}
						</ComboboxList>
					</ComboboxContent>
				</Combobox>
			</FieldContent>
		</Field>
	);
}

// MIDI 0-127 value picker (uncontrolled)
function Val128Picker({label, value, onChange}){
	const id = useId();
	return (
		<Field>
			<FieldContent>
				<FieldLabel htmlFor={id}>
					{label}
				</FieldLabel>
				<Input 
					defaultValue = {value}
					onChange={ e=> onChange( e.target.value ) }
					required
					type="number"
					inputMode="numeric"
					id={id}
				/>
			</FieldContent>
		</Field>	
	);
}

export function MidiNoteEventConfig( {midiNoteAction, onChange} ){
	const {action} = midiNoteAction
	const {pitch,channel,velocity} = action;
	// All fields are uncontrolled
	return (
		<div className="grid grid-cols-3 gap-2">
			<ChannelPicker channel={channel.value} onChange={ next => action.channel.value = next } />	  
			<Val128Picker label={"Pitch"} value={pitch} onChange={ next => action.pitch.value = next } />  	  
			<Val128Picker label={"Velocity"} value={velocity} onChange={ next => action.velocity.value = next }  />
		</div>
	);
}

