<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        // Rate limit per email+ip: 5 attempts per minute
        $key = 'login:'.sha1(strtolower($request->input('email')).'|'.$request->ip());
        if (RateLimiter::tooManyAttempts($key, 5)) {
            return response()->json([
                'message' => __('Too many login attempts. Try again later.'),
            ], 429);
        }

        $user = \App\Models\User::where('email', $request->input('email'))->first();

        if (!$user || !$user->is_active || !\Illuminate\Support\Facades\Hash::check($request->input('password'), $user->password)) {
            RateLimiter::hit($key, 60);
            throw ValidationException::withMessages([
                'email' => __('These credentials do not match our records.'),
            ]);
        }

        RateLimiter::clear($key);

        $token = $user->createToken('panel');

        \App\Models\ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'auth.login',
            'context' => ['ip' => $request->ip()],
        ]);

        return response()->json([
            'data' => [
                'token' => $token->plainTextToken,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'display_name' => $user->display_name,
                    'email' => $user->email,
                    'role' => $user->role,
                ],
            ],
        ]);
    }

    public function me(Request $request)
    {
        $u = $request->user();
        return response()->json(['data' => [
            'id' => $u->id,
            'name' => $u->name,
            'display_name' => $u->display_name,
            'email' => $u->email,
            'role' => $u->role,
        ]]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'ok']);
    }
}
