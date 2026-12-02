'use strict';

// CommonJS port of decode-uri-component 0.5.1 (MIT, Sam Verschueren).
// query-string 7 calls this with require() and expects a function, and its
// 0.2.x dependency turns "+" into a space before decoding. The 0.5.1 release
// is ESM-only and dropped that plus handling, so expo-router cannot take it
// directly. The fallback below is the 0.5.1 single-pass decoder: it does not
// rescan decoded output, which is what made 0.2.2 hang on malformed input.

const token = '%[a-f0-9]{2}';
const multiMatcher = new RegExp('(' + token + ')+', 'gi');
const hexPair = /^[a-f\d]{2}$/i;

function parsePercentByte(input, position) {
	if (input.codePointAt(position) !== 37 || position + 3 > input.length) {
		return;
	}

	const digits = input.slice(position + 1, position + 3);

	if (!hexPair.test(digits)) {
		return;
	}

	return {byte: Number.parseInt(digits, 16), next: position + 3};
}

function utf8SequenceLength(byte) {
	if (byte <= 0x7F) {
		return 1;
	}

	if (byte >= 0xC2 && byte <= 0xDF) {
		return 2;
	}

	if (byte >= 0xE0 && byte <= 0xEF) {
		return 3;
	}

	if (byte >= 0xF0 && byte <= 0xF4) {
		return 4;
	}

	return 0;
}

function isContinuationByte(byte) {
	return byte >= 0x80 && byte <= 0xBF;
}

function decode(input) {
	try {
		return decodeURIComponent(input);
	} catch (err) {
		let output = '';
		let position = 0;

		while (position < input.length) {
			if (input.codePointAt(position) !== 37) {
				output += input.charAt(position);
				position++;
				continue;
			}

			const firstByte = parsePercentByte(input, position);

			if (!firstByte) {
				output += input.charAt(position);
				position++;
				continue;
			}

			const sequenceLength = utf8SequenceLength(firstByte.byte);

			if (sequenceLength === 0) {
				const pair = input.slice(position, position + 6);

				if (pair === '%FE%FF' || pair === '%FF%FE') {
					output += '\uFFFD\uFFFD';
					position += 6;
					continue;
				}

				output += input.slice(position, position + 3);
				position += 3;
				continue;
			}

			let end = firstByte.next;
			let validSequence = true;

			for (let index = 1; index < sequenceLength; index++) {
				const nextByte = parsePercentByte(input, end);

				if (!nextByte || !isContinuationByte(nextByte.byte)) {
					validSequence = false;
					break;
				}

				end = nextByte.next;
			}

			if (validSequence) {
				const encodedSequence = input.slice(position, end);

				try {
					output += decodeURIComponent(encodedSequence);
					position = end;
					continue;
				} catch (error) {
					// Invalid UTF-8 despite the right shape. Emit the first byte literally.
				}
			}

			const literal = input.slice(position, position + 3);
			output += literal === '%C2' ? '\uFFFD' : literal;
			position += 3;
		}

		return output;
	}
}

function customDecodeURIComponent(input) {
	multiMatcher.lastIndex = 0;
	return input.replace(multiMatcher, function (run) {
		return decode(run);
	});
}

module.exports = function decodeUriComponent(encodedURI) {
	if (typeof encodedURI !== 'string') {
		throw new TypeError('Expected `encodedURI` to be of type `string`, got `' + typeof encodedURI + '`');
	}

	const input = encodedURI.replace(/\+/g, ' ');

	try {
		return decodeURIComponent(input);
	} catch (err) {
		return customDecodeURIComponent(input);
	}
};
