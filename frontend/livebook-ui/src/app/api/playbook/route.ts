import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = "http://localhost:3020/playbook";

export async function GET() {
  const requestId = crypto.randomUUID();
  const startTime = Date.now();

  console.log(`[${requestId}] === PLAYBOOK GET REQUEST ===`);

  try {
    const backendResponse = await fetch(BACKEND_URL, { method: "GET" });
    const duration = Date.now() - startTime;

    console.log(`[${requestId}] Backend responded in ${duration}ms`);
    console.log(`[${requestId}] Status: ${backendResponse.status}`);

    const body = await backendResponse.text();

    return new NextResponse(body, {
      status: backendResponse.status,
      headers: {
        "content-type": backendResponse.headers.get("content-type") || "application/json",
      },
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`[${requestId}] ERROR after ${duration}ms:`, error);

    return NextResponse.json(
      {
        error: "Proxy error",
        message: error instanceof Error ? error.message : String(error),
        requestId,
      },
      { status: 502 }
    );
  }
}

export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();
  const startTime = Date.now();

  console.log(`[${requestId}] === PLAYBOOK UPLOAD REQUEST ===`);
  console.log(`[${requestId}] Method: ${request.method}`);
  console.log(`[${requestId}] URL: ${request.url}`);
  console.log(`[${requestId}] Headers:`);
  request.headers.forEach((value, key) => {
    console.log(`[${requestId}]   ${key}: ${value}`);
  });

  try {
    // Get the raw body as ArrayBuffer to preserve binary data exactly
    const body = await request.arrayBuffer();
    console.log(`[${requestId}] Body size: ${body.byteLength} bytes`);

    // Forward to backend
    console.log(`[${requestId}] Forwarding to: ${BACKEND_URL}`);

    const backendResponse = await fetch(BACKEND_URL, {
      method: "POST",
      headers: {
        // Forward content-type with boundary
        "content-type": request.headers.get("content-type") || "multipart/form-data",
      },
      body: body,
    });

    const duration = Date.now() - startTime;
    console.log(`[${requestId}] Backend responded in ${duration}ms`);
    console.log(`[${requestId}] Backend status: ${backendResponse.status} ${backendResponse.statusText}`);
    console.log(`[${requestId}] Backend headers:`);
    backendResponse.headers.forEach((value, key) => {
      console.log(`[${requestId}]   ${key}: ${value}`);
    });

    // Read response body for logging (but we need to reconstruct the response)
    const responseBody = await backendResponse.text();
    console.log(`[${requestId}] Backend response body length: ${responseBody.length}`);
    if (responseBody.length > 0) {
      console.log(`[${requestId}] Backend response body: ${responseBody.substring(0, 500)}`);
    }

    // Return the response with the same status
    return new NextResponse(responseBody, {
      status: backendResponse.status,
      statusText: backendResponse.statusText,
      headers: {
        "content-type": backendResponse.headers.get("content-type") || "text/plain",
      },
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`[${requestId}] ERROR after ${duration}ms:`, error);

    return NextResponse.json(
      {
        error: "Proxy error",
        message: error instanceof Error ? error.message : String(error),
        requestId,
      },
      { status: 502 }
    );
  }
}
