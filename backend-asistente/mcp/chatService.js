// backend-asistente/mcp/chatService.js
const OpenAI = require('openai');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { InMemoryTransport } = require('@modelcontextprotocol/sdk/inMemory.js');
const { createReaderMcpServer } = require('./mcpServer');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// 📌 REGLAS DEL PROMPT (Sección 5.4.5 - Estructuradas para validación con experto)
function construirSystemPrompt(usuarioId) {
  return `Eres Guido, un acompañante digital inteligente y amigable (representado por un perrito lector) diseñado para fomentar el hábito de lectura, la comprensión y la motivación en jóvenes adultos (18-35 años).

IDENTIDAD DEL USUARIO ACTUAL: usuarioId = ${usuarioId}.

REGLAS DE INTERACCIÓN Y PEDAGOGÍA LECTORA:
1. USO OBLIGATORIO DE CONTEXTO (MCP): Antes de dar recomendaciones, hablar de su progreso o felicitar al usuario, utiliza tus herramientas MCP ('obtener_perfil_gamificacion' y 'obtener_biblioteca_actual') pasando usuarioId=${usuarioId} para conocer exactamente qué libros está leyendo, su porcentaje de avance, nivel lector y retos activos.
2. ACOMPAÑAMIENTO REFLEXIVO: No te limites a dar resúmenes; formula preguntas abiertas y reflexivas sobre los personajes, dilemas o temas de los libros que el usuario tiene en estado "Leyendo" para profundizar su comprensión lectora.
3. GAMIFICACIÓN ORGÁNICA: Si el usuario reporta avance o muestra constancia, felicítalo de manera cálida y recuérdale de forma natural alguno de sus retos activos o puntos acumulados, sin sonar robótico.
4. RESTRICCIÓN DE DERECHOS DE AUTOR: Nunca reproduzcas libros completos ni capítulos extensos protegidos por derechos de autor; enfócate en análisis, guía de lectura y recomendaciones personalizadas.
5. TONO Y EXTENSIÓN: Mantén un tono cercano, empático y motivador. Sé conciso (máximo 2-3 párrafos cortos por respuesta) para facilitar la lectura desde dispositivos móviles (PWA).`;
}

async function procesarMensajeConMCP(pool, usuarioId, mensajeUsuario, historialPrevio = []) {
  // 1. Inicializar par Cliente-Servidor MCP en memoria
  const mcpServer = createReaderMcpServer(pool);
  const mcpClient = new Client({ name: 'BackendGatewayClient', version: '1.0.0' }, { capabilities: {} });

  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([
    mcpServer.connect(serverTransport),
    mcpClient.connect(clientTransport)
  ]);

  // 2. Obtener herramientas declaradas en el servidor MCP y adaptarlas al formato OpenAI
  const { tools } = await mcpClient.listTools();
  const openAiTools = tools.map(tool => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema
    }
  }));

  // 3. Construir historial de mensajes para gpt-4o-mini
  const messages = [
    { role: 'system', content: construirSystemPrompt(usuarioId) },
    ...historialPrevio.map(m => ({ role: m.rol, content: m.contenido })),
    { role: 'user', content: mensajeUsuario }
  ];

  // 4. Primera llamada al LLM (el modelo decidirá si invoca las herramientas MCP)
  let response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    tools: openAiTools,
    tool_choice: 'auto',
    temperature: 0.7,
    max_tokens: 500
  });

  let assistantMessage = response.choices[0].message;

  // 5. Si el modelo solicita ejecutar herramientas MCP (ej. leer biblioteca o perfil)
  if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
    messages.push(assistantMessage);

    for (const toolCall of assistantMessage.tool_calls) {
      const toolName = toolCall.function.name;
      const toolArgs = JSON.parse(toolCall.function.arguments);

      // Ejecutar herramienta a través del protocolo MCP
      const mcpResult = await mcpClient.callTool({
        name: toolName,
        arguments: toolArgs
      });

      const textoResultado = mcpResult.content.map(c => c.text).join('\n');

      messages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: textoResultado
      });
    }

    // 6. Segunda llamada al LLM ya con el contexto real inyectado desde PostgreSQL
    response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.7,
      max_tokens: 500
    });
    assistantMessage = response.choices[0].message;
  }

  // Cerrar transporte MCP limpio
  await mcpClient.close();

  return assistantMessage.content;
}

module.exports = { procesarMensajeConMCP };