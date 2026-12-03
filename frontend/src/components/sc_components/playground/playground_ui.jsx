import { memo, useState, useEffect, useId } from 'react';
import { useEngineStore }  from "@/services/engine";
import { UiAction, TYPES as UI_TYPES, typeValueToKey } from "./lib/ui.js";

import { MidiNoteEventConfig } from "./midi.jsx"

import { ScModal } from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group";
import { Input } from "@/components/ui/input";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

import { 
	Settings,
	Trash,
	Save,
	WrenchOff,
	Wrench,
	SquareDashedPlus ,
} from "lucide-react";

export const MODES = {
	EDIT : 0,
	PLAY : 1
}

function UiElementAction({action, deleteAction}){
	
	const [type, setType] = useState(action?.type)
	
	function OnTypeChange(next_type){
		setType(UI_TYPES[next_type]);
	}
	
	const type_input_id = useId();
	const selected_type_key = typeValueToKey(type);
	return ( 
		<div className="grid md:grid-cols-[1fr_2fr_auto] items-end gap-2 border p-2">

			<Field>
				<FieldContent>
					<FieldLabel htmlFor={type_input_id}>
						Type
					</FieldLabel>
					<Combobox 
						items={Object.keys(UI_TYPES)}
						value={selected_type_key}
						onValueChange={setType}
					>
						<ComboboxInput id={type_input_id} aria-label="Action type" placeholder="Type" required/>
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

			<div>
				{type === UI_TYPES.MIDI_NOTE && 
					<>
						<MidiNoteEventConfig midiNoteAction={action}/>
					</>
				}
			</div>
			<Button 
				onClick={deleteAction} 
				variant="destructive" 
				aria-label="delete action">
					<Trash/>
			</Button>
		</div>
	)
}

export function UiElement({uiElement, mode, onEdit}){
	
    const sendMessage = useEngineStore(
        (state) => state.sendMessage
    );
	
	function trigger(){
		const buffer = uiElement.triggerAction();
		const r = sendMessage({
			target : "web_playground", 
			data : buffer
		});
	}
	
	function release(){
		const buffer = uiElement.releaseAction();
		sendMessage({
			target : "web_playground", 
			data : buffer
		});
	}
	
	const button = <Button 
				className="min-w-0 flex-1 truncate" 
				onPointerDown={(e) => {
					e.currentTarget.setPointerCapture(e.pointerId);
					trigger();
				}}
				onPointerUp={release}
				onPointerCancel={release}
			>
				{uiElement.name}
			</Button>
	
	
	if(mode === MODES.PLAY){
		return(button)
	}
	else if(mode === MODES.EDIT){
		return(
			<ButtonGroup className="w-full overflow-hidden">
				{button}
				<Button className="shrink-0" aria-label="Edit UI Element" onClick={()=>onEdit(uiElement)}>
					<Settings />
				</Button>
			</ButtonGroup>
		)
	}
}

export function UiElementEditionModal({className, uiElement, onClose, updateUiElement, deleteUiElement}){
	
	const [open,setOpen] = useState(false);
	const [name,setName] = useState(uiElement?.name);
	const [actions, setActions] = useState(uiElement?.actions || [])
	
	const name_input_id = useId();
	const form_id = useId();
	
	useEffect( ()=>{
		if(uiElement){
			setOpen(true);
			setName(uiElement.name);
			setActions(uiElement.actions);
		}
		else setOpen(false);
	}, [uiElement])
	
	if(!uiElement) return null;
	
	function onSubmit(e){
		e.preventDefault();
		updateUiElement(uiElement.id, {
			name, actions
		})
	}
	
	
	function deleteAction(delete_id){
		console.log("delete")
		setActions( v => v.filter( ({id}) => id !== delete_id) );
	}
	
	function addAction(e){
		setActions( v => [...v, new UiAction()] )
	}
	
	return (
		<ScModal 
			open={open}
			setOpen={setOpen}
			onOpenChange = { (next)=> {!next && onClose()} }
			header={<>Editing playground UI Element <i>{uiElement.name} <small>({uiElement.id})</small></i></>}
			footer={
				<ButtonGroup>
				<Button variant="destructive" onClick={()=>deleteUiElement(uiElement.id)}><Trash/></Button>
				<Button type="submit" form={form_id}><Save/></Button>
				</ButtonGroup>
			}
		>
		
			<form id={form_id} onSubmit={onSubmit} >
			
				<div className="grid gap-4 items-center">
				
					<Field>
						<FieldContent>
							<FieldLabel htmlFor={name_input_id}>
							Name
							</FieldLabel>
						<Input 
							type="text"
							id={name_input_id}
							value={name}
							onChange={e=>{setName(e.target.value)}}
						/>
						</FieldContent>
					</Field>	
					
					<div className="grid gap-2 items-center">
						<strong>Actions</strong>
						{actions.length === 0 && 
							<div>
								No actions. Use the button below to create one.
							</div>
						}
						{actions.map( action => 
							<UiElementAction 
								key={action.id}
								action={action} 
								deleteAction={()=>{deleteAction(action.id)}}
							/>
						)}
						<Button onClick={addAction} type="button" aria-label={`Add an action to UI element ${name}`}><SquareDashedPlus aria-hidden/></Button>
					</div>
					
				</div>
				
				
				
			</form>
			
		</ScModal>	
	);
}
