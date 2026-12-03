/* This file badly needs to be split*/

import { memo, useState } from 'react';
import { useEngineStore }  from "@/services/engine";
import { PlaygroundUiElement } from "./lib/ui.js";

import { UiElement, UiElementEditionModal, MODES } from "./playground_ui.jsx";
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group";
import { 
	WrenchOff,
	Wrench,
	SquareDashedPlus ,
} from "lucide-react";

export const WebPlaygroundWidget = memo( ()=> {
	
    const component = useEngineStore(
        (state) => state.engine?.project?.components?.web_playground
    );
	
    const config = useEngineStore(
        (state) => state.engine?.project?.config?.components?.web_playground
    );
	
	const [mode, setMode] = useState(MODES.PLAY);
	const [UiElements, setUiElements] = useState([])
	const [editedUilElement, setEditedUiElement] = useState(null)

	function deleteUiElement(id) {
		setUiElements(v =>
			v.filter(action => (action.id !== id))
		);
		if(editedUilElement.id === id) setEditedUiElement(null);
	}

	function updateUiElement(id, updates) {
		setUiElements(v =>
			v.map(uiElement => {
				if (uiElement.id === id) {
					uiElement.update(updates);
				}
				return uiElement;
			})
		);
		if(editedUilElement.id === id) setEditedUiElement(null);
	}

	function createUiElement(){
		setUiElements( v => [...v, new PlaygroundUiElement()] )
	}
	
	return (
		<div className="grid gap-2">
			
			<div className="grid gap-2 grid-cols-3">
				{ UiElements.map( uiElement => <UiElement key={uiElement.id} uiElement={uiElement} mode={mode} onEdit={setEditedUiElement} /> ) }
			</div>
			
			<ButtonGroup>
				{ mode === MODES.EDIT &&
					<>
						<Button onClick={()=>setMode(MODES.PLAY)} aria-label="Stop editing layout"><WrenchOff aria-hidden /></Button>
						<Button onClick={createUiElement} aria-label="Create new UI element"><SquareDashedPlus aria-hidden/></Button>
					</>
				}
				{ mode === MODES.PLAY &&
					<Button  aria-label="Edit layout" onClick={()=>setMode(MODES.EDIT)}><Wrench /></Button>
				}
			</ButtonGroup>
			
			<UiElementEditionModal 
				uiElement={editedUilElement} 
				onClose={()=>{setEditedUiElement(null)}} 
				updateUiElement={updateUiElement} 
				deleteUiElement={deleteUiElement}
			/>
			
		</div>
	);
});