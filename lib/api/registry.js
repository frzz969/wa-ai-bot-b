'use strict';

const tools = new Map();

function validateDef(def) {
  if (!def || typeof def !== 'object') throw new Error('def wajib object.');
  if (typeof def.id !== 'string' || !def.id.trim()) throw new Error('def.id wajib string.');
}

function registerTool(def) {
  validateDef(def);
  const id = def.id.trim();
  const tool = Object.assign({}, def, { id });
  tools.set(id, tool);
  return tool;
}

function getTool(id) {
  if (typeof id !== 'string') return undefined;
  return tools.get(id) || undefined;
}

function listTools() {
  return Array.from(tools.values());
}

function clearTools() {
  tools.clear();
}

module.exports = { registerTool, getTool, listTools, clearTools };
