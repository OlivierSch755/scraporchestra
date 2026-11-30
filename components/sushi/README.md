# SUSHI Component

**sushi** component wraps around [Elk Audio Sushi](https://github.com/elk-audio/sushi) engine using GRPC.

Elk Audio OS is specifically designed to provide a low-latency kernel for Sushi (DSP engine & plugin host). 
Node.js runtime uses GRPC to manage Sushi and expose its features via the webUi. 

## Build 

As ScrapOrchestra is primarily intended to be used on ELK-Pi releases (which already includes sushi binaries), there is no build recipe here. 

## Editor mode

User can manually start the editor mode of this component. Doing this will invoke the ``sushi-webui`` utility with the appropriate flags so its session management will be scoped under a ScrapOrchestra project directory structure.
It does not require restarting Sushi. 

This enables webUi user to edit Sushi audio graph in real time, which greatly facilitates tasks like : 
* add / remove tracks
* inspect / edit audio routing
* inspect / edit midi routing 
* add / remove processors
* inspect / edit processor parameters and properties 
* interact with Sushi inner transport controller (tempo, time signature, play pause...)



## Lifecycle

### Installation phase
* Default configuration file ```empty.json``` is copied into the project directory as ```sushi_config.json```. 
    * This is exactly the ```empty.json``` usually found in ```/home/mind/config_files/empty.json```. 
    * You could edit it if you need a different default config when installing Sushi in a new project. 


### Initialization phase
* ```sushi``` executable is spawned as a child process. 
* It receives via command-line arguments : 
    * path to project ```sushi_config.json``` file 
    * optional directive to change OSC send port
    * optional directive to set audio driver (RASPA ```-r``` is the default setting and is currently not selectable anywhere).
* Child process is spawned with environment variables that can be set from the webUi. 
* Node.js runtime uses grpc-js implementation of ```client.waitForReady()``` as a signal that Sushi is done loading. 
* Once Sushi GRPC server is live, component performs a basic handshake by calling ```SystemController.GetSushiApiVersion()``` and verifies the API version matches its internal version. 
* If a file named ```sushi_session.bin``` exists in the project directory, it will be read and fed into Sushi via GRPC ```SessionController.RestoreSession(...)```.
* If a file named ```sushi_session.bin.external.json``` exists in the project directory, it will be used to force Sushi to do another pass of string properties restoration for VST3 plugins (see section *Session data* below).
* Send Ready event if everything succeeded. 


### Save project phase
* Calls GRPC ```SessionController.saveSession(...)``` and save the binary data as ```sushi_session.bin``` in project directory. 
* Traverses the Session data and saves VST3 string properties in a separate file (see section *Session data* below).

### Close phase 
* Terminates Sushi process. 
* Clear editor resources if opened. 

## Config data 
The following entries may be stored in the project configuration: 
* Audio driver (this is actually not implemented in the UI and should move to a global Sushi config in the future, so avoid relying on it)
* OSC send port ```--osc-send-port```
* User-defined environment variables

Not implemented yet: 
* Allow UI to edit the number of MIDI ports (via editing of ```sushi_config.json```)
* OSC receive port ```--osc-rcv-port```
* OSC receive port ```--osc-send-ip```
* Multicore ```--multicore-processing```

## Session data 
Component session is saved in project directory in a single file: ```sushi_session.bin```

Despite Sushi now supporting string properties restoration, there still is a small race condition that can make some VST3 not determinitic when restoring a session. A workaround is implemented that consists of traversing the session representation and saving string properties in a separate file : ```sushi_session.bin.external.json```.