(function () {
    window.VRC = window.VRC || {};
    window.VRC.io = window.VRC.io || {};

    function parseTokens(parameters, onRepeat) {
        let output = [];

        function isUpperCaseLetter(character) {
            return /[A-Z_]/.test(character);
        }

        function isLowerCaseLetter(character) {
            return /[a-z]/.test(character);
        }

        function isNumberLike(character) {   /* includes numbers and version numbers.  For example: 2, 0.05, -2, 0.1.1.2 or a series of numbers separarted by a space*/
            return /[\-.0-9+ ]/.test(character);
        }

        let i = 0;

        let objCount = 0;

        const charType = {
            Start: 0,
            CapLetter: "CapLetter",
            CapNum: "CapNum",
            LowLetter: "LowLetter",
            LowNum: "LowNum",
            OpenTilde: "OpenTilde",
            BetweenTilde: "BetweenTilde",
            EndTilde: "EndTilde",
            OpenLowLetterTilde: "OpenLowLetterTilde",
            BetweenLowLetterTilde: "BetweenLowLetterTilde",
            EndLowLetterTilde: "EndLowLetterTilde"
        }

        let lastCharType = charType.Start;

        let strBldrLowerCase = '';

        let lowerCaseLetters = '';

        while (i < parameters.length) {
            let char = parameters[i];
            if (char === '_' && (lastCharType != charType.BetweenTilde) && (lastCharType != charType.BetweenLowLetterTilde)) {  /* represents a repeat of the last Capital Letter used. Must also exclude BetweenLowLetterTilde (the cw~<JSON>~ blob's state) — a literal underscore inside the blob (e.g. "data_fill", "data_opacity") would otherwise be misread as the shorthand and clone/split the item mid-blob, corrupting the parse into multiple bogus items (confirmed live: 1 wallCustomWindow -> 2 duplicates + a phantom stageFloor). */
                deleteBlankDotKeys(output[objCount]);
                if (onRepeat) onRepeat();
                output.push(structuredClone(output[objCount]));
                objCount += 1;
                lastCharType = charType.CapLetter;
            }
            else if (lastCharType === charType.Start) {
                if (isUpperCaseLetter(char)) {
                    output.push({ "sid": char });
                    lastCharType = charType.CapLetter;
                } else {
                    console.error('Error parsing Short XY Parameter.  lastChar === chartType.Start but next character is not UpperCase.  Current character: ', char);
                }
            }
            else if (isUpperCaseLetter(char) && lastCharType === charType.CapLetter) {
                output[objCount].sid += char;
                lastCharType = charType.CapLetter;
            }
            else if (isNumberLike(char) && lastCharType === charType.CapLetter) {
                output[objCount].value = char;
                lastCharType = charType.CapNum;
            }
            else if (isNumberLike(char) && lastCharType === charType.CapNum) {
                output[objCount].value += char;
                lastCharType = charType.CapNum;
            }
            else if (isLowerCaseLetter(char) && lastCharType != charType.LowLetter && lastCharType != charType.BetweenTilde && lastCharType != charType.OpenTilde && lastCharType != charType.OpenLowLetterTilde && lastCharType != charType.BetweenLowLetterTilde) {

                strBldrLowerCase = char;
                lastCharType = charType.LowLetter;
            }
            else if (isLowerCaseLetter(char) && lastCharType === charType.LowLetter) {

                strBldrLowerCase += char;
                lastCharType = charType.LowLetter;
            }
            else if (isNumberLike(char) && lastCharType === charType.LowLetter) {
                lowerCaseLetters = strBldrLowerCase;
                strBldrLowerCase = '';
                output[objCount][lowerCaseLetters] = char;
                lastCharType = charType.LowNum;
            }
            else if (isNumberLike(char) && lastCharType === charType.LowNum) {
                output[objCount][lowerCaseLetters] += char;
                lastCharType = charType.LowNum;
            }
            else if (char === '~' && lastCharType === charType.LowLetter) {
                lastCharType = charType.OpenLowLetterTilde;

            }
            else if (char === '~' && lastCharType != charType.BetweenTilde && lastCharType != charType.BetweenLowLetterTilde && lastCharType != charType.OpenTilde && lastCharType != charType.OpenLowLetterTilde) {
                lastCharType = charType.OpenTilde;

            }
            else if (lastCharType === charType.OpenLowLetterTilde && char != '~') {
                lowerCaseLetters = strBldrLowerCase;
                strBldrLowerCase = '';
                output[objCount][lowerCaseLetters] = char;
                lastCharType = charType.BetweenLowLetterTilde;

            }
            else if (lastCharType === charType.OpenTilde && char != '~') {
                output[objCount].text = char;
                lastCharType = charType.BetweenTilde;

            }
            else if (lastCharType === charType.BetweenLowLetterTilde && char != '~') {
                output[objCount][lowerCaseLetters] += char;
                lastCharType = charType.BetweenLowLetterTilde;

            }
            else if (lastCharType === charType.BetweenTilde && char != '~') {
                output[objCount].text += char;
                lastCharType = charType.BetweenTilde;

            }
            else if ((lastCharType === charType.OpenLowLetterTilde || lastCharType === charType.OpenTilde) && char === '~') {
                output[objCount].text = "";
                lastCharType = charType.EndTilde;

            }
            else if ((lastCharType === charType.BetweenTilde || lastCharType === charType.BetweenLowLetterTilde) && char === '~') {
                lastCharType = charType.EndTilde;

            }
            else if (isUpperCaseLetter(char) && lastCharType != charType.CapLetter && lastCharType != charType.BetweenTilde && lastCharType != charType.BetweenLowLetterTilde) {

                if (Object.keys(output[objCount]).length === 1) {
                    output[objCount].value = strBldrLowerCase;
                    strBldrLowerCase = '';
                }
                output.push({ "sid": char });
                objCount += 1;
                lastCharType = charType.CapLetter;
            }
            if ((parameters.length - 1) === i && Object.keys(output[objCount]).length === 1) {
                output[objCount].value = strBldrLowerCase;
            }

            i += 1;


        }

        deleteBlankDotKeys(output[objCount]);

        /* deleteBlankDotKeys: t==='.' sentinel (was assignment bug). */
        function deleteBlankDotKeys(outputObj) {

            if (outputObj.t === '.') {
                delete outputObj.t;
                delete outputObj.text;
            }

            for (const [key, value] of Object.entries(outputObj)) {
                if (value === '.') {
                    delete outputObj[key];

                }
            }
        }

        return output;
    }

    window.VRC.io.shareableUrl = {
        parseTokens: parseTokens,
    };
})();
