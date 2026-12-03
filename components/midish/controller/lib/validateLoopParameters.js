
function validateLoopParameters(start, end){
	if( ! Number.isSafeInteger(start) ) throw new TypeError(`Loop start must be an integer`);
	if( ! Number.isSafeInteger(end) ) throw new TypeError(`Loop end must be an integer`);

	if(start > end){
		throw new TypeError("Loop start position must be a point in time before loop end position");
	}
}

module.exports = {
	validateLoopParameters
}