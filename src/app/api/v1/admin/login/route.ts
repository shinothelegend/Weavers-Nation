import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdmin, COOKIE_NAME } from '@/lib/auth';
import { createErrorEnvelope } from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return createErrorEnvelope('VALIDATION_ERROR', 'Email and password are required.', {
        email: !email ? 'Email is required' : '',
        password: !password ? 'Password is required' : '',
      });
    }

    const authResult = await authenticateAdmin(email, password);
    if (!authResult) {
      return createErrorEnvelope('AUTHENTICATION_FAILED', 'Invalid email or password.', {
        auth: 'Incorrect credentials provided.',
      }, 401);
    }

    const response = NextResponse.json({
      success: true,
      token: authResult.token,
      admin: {
        id: authResult.admin.id,
        email: authResult.admin.email,
      },
    });

    response.cookies.set(COOKIE_NAME, authResult.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 24 * 60 * 60,
    });

    return response;
  } catch (error: any) {
    return createErrorEnvelope('INTERNAL_ERROR', error.message || 'Login failed.', {}, 500);
  }
}

