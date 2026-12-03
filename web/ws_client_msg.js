class WsClientMessage{
	
	target;
	data;
	id;

	static id = 0;
	
	static create(target, data){
		const instance = new WsClientMessage(target, data);
		instance.id = this.id++;
		return instance;
	}
	
	constructor( target, data ){
		this.target = target;
		this.data = data;
	}
	
	toJSON(){
		return {
			id : this.id,
			target : this.target,
			data : this.data,
		}
	}
	
	static fromJsonString(rawMessage){
		try{
			const message = JSON.parse(rawMessage);
			return new this(message.target, message.data)
		}
		catch(err){
			console.warn("Invalid client message: "+ str);
			return null;
		}
		
	}
	
	
}

module.exports = {WsClientMessage}