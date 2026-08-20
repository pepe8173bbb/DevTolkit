/* Dialect-neutral SQL formatter for common PostgreSQL, MySQL, SQL Server and SQLite syntax. */
(function (window) {
    const lineBreakKeywords = new Set([
        'SELECT', 'FROM', 'WHERE', 'HAVING', 'ORDER BY', 'GROUP BY', 'LIMIT', 'OFFSET',
        'UNION', 'UNION ALL', 'EXCEPT', 'INTERSECT', 'VALUES', 'SET', 'RETURNING',
        'ON CONFLICT', 'WINDOW', 'FETCH', 'FOR UPDATE', 'FOR SHARE'
    ]);
    const clauseKeywords = new Set(['AND', 'OR', 'WHEN', 'ELSE']);
    const joinPattern = /^(LEFT|RIGHT|FULL|INNER|CROSS)?\s*JOIN$/;
    const keywordPattern = /^(SELECT|FROM|WHERE|HAVING|ORDER\s+BY|GROUP\s+BY|LIMIT|OFFSET|UNION(?:\s+ALL)?|EXCEPT|INTERSECT|VALUES|SET|RETURNING|ON\s+CONFLICT|WINDOW|FETCH|FOR\s+(?:UPDATE|SHARE)|LEFT\s+JOIN|RIGHT\s+JOIN|FULL\s+JOIN|INNER\s+JOIN|CROSS\s+JOIN|JOIN|AND|OR|WHEN|ELSE|CASE|END|AS|ON)$/i;

    function tokenize(sql) {
        const tokens = [];
        let current = '';
        let quote = '';
        let index = 0;

        const pushCurrent = () => {
            if (current.trim()) tokens.push({ type: 'word', value: current.trim() });
            current = '';
        };

        while (index < sql.length) {
            const character = sql[index];
            const next = sql[index + 1];
            if (quote) {
                current += character;
                if (character === quote) {
                    if (next === quote) {
                        current += next;
                        index += 2;
                        continue;
                    }
                    quote = '';
                }
                index++;
                continue;
            }
            if (character === "'" || character === '"' || character === '`') {
                quote = character;
                current += character;
                index++;
                continue;
            }
            if (character === '-' && next === '-') {
                pushCurrent();
                const end = sql.indexOf('\n', index);
                const comment = end === -1 ? sql.slice(index) : sql.slice(index, end);
                tokens.push({ type: 'comment', value: comment.trim() });
                index = end === -1 ? sql.length : end;
                continue;
            }
            if (character === '/' && next === '*') {
                pushCurrent();
                const end = sql.indexOf('*/', index + 2);
                const comment = end === -1 ? sql.slice(index) : sql.slice(index, end + 2);
                tokens.push({ type: 'comment', value: comment.trim() });
                index = end === -1 ? sql.length : end + 2;
                continue;
            }
            if ('(),;'.includes(character)) {
                pushCurrent();
                tokens.push({ type: 'symbol', value: character });
                index++;
                continue;
            }
            if (/\s/.test(character)) {
                pushCurrent();
                index++;
                continue;
            }
            current += character;
            index++;
        }
        pushCurrent();
        return tokens;
    }

    function combineKeywords(tokens) {
        const combined = [];
        for (let index = 0; index < tokens.length; index++) {
            const current = tokens[index];
            const next = tokens[index + 1];
            const nextNext = tokens[index + 2];
            if (current.type === 'word' && next?.type === 'word') {
                const pair = `${current.value.toUpperCase()} ${next.value.toUpperCase()}`;
                if (lineBreakKeywords.has(pair) || joinPattern.test(pair)) {
                    combined.push({ type: 'keyword', value: pair });
                    index++;
                    continue;
                }
                if (current.value.toUpperCase() === 'ON' && next.value.toUpperCase() === 'CONFLICT' && nextNext?.value.toUpperCase() === 'DO') {
                    combined.push({ type: 'keyword', value: 'ON CONFLICT' });
                    index++;
                    continue;
                }
            }
            if (current.type === 'word' && keywordPattern.test(current.value)) {
                combined.push({ type: 'keyword', value: current.value.replace(/\s+/g, ' ').toUpperCase() });
            } else {
                combined.push(current);
            }
        }
        return combined;
    }

    function format(sql, options = {}) {
        if (typeof sql !== 'string' || !sql.trim()) return '';
        const indent = options.indent || '    ';
        const tokens = combineKeywords(tokenize(sql));
        const lines = [];
        let line = '';
        let depth = 0;
        let selectList = false;

        const flush = () => {
            if (line.trim()) lines.push(`${indent.repeat(depth)}${line.trim()}`);
            line = '';
        };
        const append = value => { line += line ? ` ${value}` : value; };

        tokens.forEach(token => {
            const value = token.value;
            const upper = value.toUpperCase();
            if (token.type === 'comment') {
                flush();
                lines.push(`${indent.repeat(depth)}${value}`);
                return;
            }
            if (value === '(') {
                append('(');
                depth++;
                return;
            }
            if (value === ')') {
                flush();
                depth = Math.max(0, depth - 1);
                line = ')';
                return;
            }
            if (value === ',') {
                line = `${line.trim()},`;
                if (selectList || depth > 0) flush();
                return;
            }
            if (value === ';') {
                line = `${line.trim()};`;
                flush();
                return;
            }
            if (token.type === 'keyword' && lineBreakKeywords.has(upper)) {
                flush();
                append(upper);
                selectList = upper === 'SELECT';
                return;
            }
            if (token.type === 'keyword' && joinPattern.test(upper)) {
                flush();
                append(upper);
                selectList = false;
                return;
            }
            if (token.type === 'keyword' && clauseKeywords.has(upper)) {
                flush();
                append(upper);
                return;
            }
            if (upper === 'CASE') {
                flush();
                append('CASE');
                depth++;
                return;
            }
            if (upper === 'END') {
                flush();
                depth = Math.max(0, depth - 1);
                append('END');
                return;
            }
            append(value);
        });
        flush();
        return lines.join('\n').replace(/\s+([,)])/g, '$1').replace(/([(])\s+/g, '$1');
    }

    window.SqlFormatter = { format };
})(window);
