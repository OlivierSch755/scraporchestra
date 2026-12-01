import * as MidishHttp from '@/lib/midish.js';
import { useId, useState, useEffect, memo } from "react";
import { useEngineStore }  from "@/services/engine";
import { toast } from 'sonner';




import { ScModal } from "@/components/ui/dialog"

import {
  Field,
  FieldLabel,
} from "@/components/ui/field"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"


import {Input} from  "@/components/ui/input"
import {Button} from  "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Circle, RepeatOff, Repeat } from "lucide-react";

function MeasurePicker({label ="Measure", measure, setMeasure, min = 0, max = Infinity}){
	const id = useId();
	
	const safeSetMeasure = (val) => {
		setMeasure(prev => {
			const next = Number(
				typeof val === "function" ? val(prev) : val
			);

			if (next < 0 || !Number.isSafeInteger(next)) {
				return 0;
			}

			return next;
		});
	};
	
	return (
		<Field>
		
			<FieldLabel htmlFor={id}>
				{label}
			</FieldLabel>
			
			<div className="grid grid-cols-4 gap-2">
			
				<Input 
					value={measure}
					inputMode="numeric"
					min={min}
					max={max}
					step="1"
					onChange={ e => safeSetMeasure(e.target.value) } 
					id={id}
					type="number"
					className="col-span-4"
				/>
				
				<Button type="button" onClick={e=>safeSetMeasure( v => v - 5 )}>-5</Button>
				<Button type="button" onClick={e=>safeSetMeasure( v => v - 1 )}>-1</Button>
				<Button type="button" onClick={e=>safeSetMeasure( v => v + 1 )}>+1</Button>
				<Button type="button" onClick={e=>safeSetMeasure( v => v + 5 )}>+5</Button>
				
			</div>
		</Field>
	);
}

export const MidishSeek = memo( ({className})=> {
	
	const measurePosition = useEngineStore(
		(state) => state.engine?.project?.components?.midish?.transport?.position?.position?.measure
	);

	const beatPosition = useEngineStore(
		(state) => state.engine?.project?.components?.midish?.transport?.position?.position?.beat
	);
	
	const [measure, setMeasure] = useState( measurePosition ?? 0 );
	const [open, setOpen] = useState(false);
	
	async function onSubmit(e){
		e.preventDefault();
		const promise = MidishHttp.transport_seek(measure);
		toast.promise(promise, {
			loading:  `Updating transport position`,
			success:  `Transport position updated`,
			error: (err) => ({
				message: `Could not update transport position`,
				description: err.message,
			}),
		});
		setOpen(false);
	}
	
	return (
		<>
			<Button className={className}
				onClick={ e => {
				setOpen(true)
				setMeasure(measurePosition);
			} }>
				{ `${measurePosition} : ${beatPosition}` }
			</Button>
				
			<ScModal 
				open={open}
				setOpen={setOpen}
				header="Transport seek"
				footer= <Button onClick={onSubmit} className="w-full">Go</Button>
			>
				<form onSubmit={onSubmit}>
					<MeasurePicker measure={measure} setMeasure={setMeasure} />
				</form>
			</ScModal>
		</>
	);
})

export const MidishArmRecordingMode = memo( ({className, variant})=> {
	
	const tracks = useEngineStore(
		(state) => state.engine?.project?.components?.midish?.session?.tracks
	);

	const formId = useId();
	const inputId = useId();

	const [armedTrack, setArmedTrack] = useState( null );
	const [open, setOpen] = useState(false);
	
	useEffect( ()=>{
		if ( tracks.length === 1 ){
			setArmedTrack(tracks[0].name);
		}
		else if ( !tracks.some(track => track.name === armedTrack ) ){
			setArmedTrack(null);
		}
	}, [tracks] );
	

	const onRecord = (e)=>{
		e.preventDefault();
		const promise = MidishHttp.transport_record(armedTrack).then( x=> setOpen(false) )
		toast.promise(promise, {
			loading:  `Starting record`,
			success:  `Recording started`,
			error: (err) => ({
				message: `Could not start recording`,
				description: err.message,
			}),
		});
	}
	
	const safeSetArmedTrack = (val) => {
		
		setArmedTrack(prev => {
			const next = String(
				typeof val === "function" ? val(prev) : val
			);
			
			if (!next || !tracks.some(track => track.name === next ) ) {
				return null;
			}

			return next;
		});
	};
	
	return (
		<>
			<Button 
				className={className}
				variant={variant}
				onClick={ e => {
				setOpen(true);
				
			} }>
				<Circle/>
			</Button>

				
				
			<ScModal 
				open={open}
				setOpen={setOpen}
				header="Configure recording mode"
				footer= <Button type="submit "form={formId} disabled={tracks.length === 0} className="w-full">Start recording</Button>
			>
			
				{ tracks.length > 0 && 
					<form onSubmit={onRecord} id={formId}>
						<Field>
							<FieldLabel htmlFor={inputId}>Record on track</FieldLabel>
							<Combobox items={tracks.map(track=>track.name)} onValueChange={safeSetArmedTrack} value={armedTrack}>
								<ComboboxInput placeholder="Select a track for recording MIDI" id={inputId} required />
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
						</Field>
					</form>
				}	
				{ tracks.length === 0 && 
					<>
						Recording must happen on a <b>track</b> but current session has none. 
						Please create at least one track before recording MIDI events. 
					</>
				}	
			
				
			</ScModal>
		</>
	);
})

export const MidishLoopSection = memo( ({className, variant})=> {
	
	const loop = useEngineStore(
		(state) => state.engine?.project?.components?.midish?.transport?.loop
	);
	
	const [loopStart, setLoopStart] = useState( loop?.start ?? 0 );
	const [loopEnd, setLoopEnd] = useState( loop?.end ?? 1 );
	const [open, setOpen] = useState(false);
	
	const formId = useId();
	
	useEffect( ()=>{
		setLoopStart(loop?.start ?? 0 )
		setLoopEnd(loop?.end ?? 1)
	}, [loop] );
	
	async function onSubmit(e){
		e.preventDefault();
		const promise = MidishHttp.transport_loop(loopStart, loopEnd);
		toast.promise(promise, {
			loading:  `Updating loop selection`,
			success:  `Loop selection updated`,
			error: (err) => ({
				message: `Could not update loop selection`,
				description: err.message,
			}),
		});
		setOpen(false);
	}
	
	async function onClearLoop(e){
		e.preventDefault();
		const promise = MidishHttp.transport_loop_clear();
		toast.promise(promise, {
			loading:  `Clearing loop mode`,
			success:  `Loop mode cleared`,
			error: (err) => ({
				message: `Could not clear loop mode`,
				description: err.message,
			}),
		});
		setOpen(false);
	}
	
	return (
		<>
			<Button 
				className={className}
				variant={variant}
				onClick={ e => {
				setOpen(true);
				
			} }>
				{ !loop && <RepeatOff /> }
				{ loop &&  
					<span className="grid gap-1 place-items-center">
						<Repeat/>
						<small>{loop.start}..{loop.end}</small>
					</span>  
				}
			</Button>

			<ScModal 
				open={open}
				setOpen={setOpen}
				header={loop ? `Currently looping from measure ${loop.start} to ${loop.end}` : "Loop is currently disabled"}
				footer= <ButtonGroup className="w-full"> 
					<Button onClick={onClearLoop} disabled={!loop} className="w-1/2" >Clear loop</Button> 
					<Button className="w-1/2" type="submit" form={formId} >Set loop</Button> 
				</ButtonGroup>
			>
			
			<form onSubmit={onSubmit} id={formId} className="grid gap-6">
				<MeasurePicker measure={loopStart} setMeasure={setLoopStart} max={loopEnd} label="Loop start"/>
				<MeasurePicker measure={loopEnd} setMeasure={setLoopEnd} min={loopStart} label=<span>Loop end <small>(must be superior or equal to start)</small></span> />
			</form>
				
			</ScModal>
		</>
	);
})

export const MidishTempoFactor = memo( ({transport, className}) => {
	
	const [open, setOpen] = useState(false);
	const [tempo, setTempo] = useState(transport.tempo_factor ?? 100);
	
	const formId = useId();
	const inputId = useId();

	const onSubmit = (e)=>{
		e.preventDefault();
		const promise = MidishHttp.tempo_set_factor(tempo);
		toast.promise(promise, {
			loading:  `Updating tempo %`,
			success:  `Tempo % updated`,
			error: (err) => ({
				message: `Could not update tempo %`,
				description: err.message,
			}),
		});
		setOpen(false);
	}
	
	const safeSetTempoFactor = (val) =>{
		setTempo( prev => {
			
			const next = Number ( typeof val === "function" ? val(prev) : val );
			if( Number.isSafeInteger(next) === false ){
				return 100;
			}
			if( next < 50 ){
				return 50;
			}
			if( next > 200 ){
				return 200;
			}	
			return next;
		})
		

	}
	
	return (
		<>
			<Button className={className} onClick={ e => {
				setOpen(true)
				setTempo(transport.tempo_factor ?? 100);
			} }>
				{transport.tempo_factor}
				%
			</Button>
			<ScModal 
				open = {open}
				setOpen = {setOpen}
				header = "Tempo factor"
				footer = <Button type="submit" form={formId} className="w-full">Update</Button>
			>		
				<form id={formId} onSubmit={onSubmit}>
						<Field>
							<FieldLabel htmlFor={inputId}>
								Factor (%)
							</FieldLabel>
							
							<div className="grid grid-cols-4 gap-2">
							
								<Input 
									value={tempo}
									inputMode="numeric"
									min="50"
									max="200"
									step="1"
									onChange={ e => setTempo(e.target.value) } 
									id={inputId} 
									type="number"
									className="col-span-4"
								/>
								
								<Button type="button" onClick={e=>safeSetTempoFactor( v => v - 5 )}>-5</Button>
								<Button type="button" onClick={e=>safeSetTempoFactor( v => v - 1 )}>-1</Button>
								
								<Button type="button" onClick={e=>safeSetTempoFactor( v => v + 1 )}>+1</Button>
								<Button type="button" onClick={e=>safeSetTempoFactor( v => v + 5 )}>+5</Button>
							</div>
						</Field>
					</form>
			</ScModal>
		
		</>
	);
	

})
