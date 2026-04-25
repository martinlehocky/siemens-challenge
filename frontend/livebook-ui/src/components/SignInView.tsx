"use client";

import { useAuth } from "../app/context/AuthContext";

export default function SignInView() {
    const { signIn } = useAuth();

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="w-full max-w-md p-8">
                <div className="text-center mb-10">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-siemens-pale mb-6">
                        <i className="ri-book-open-fill text-3xl text-siemens"></i>
                    </div>
                    <h1 className="text-4xl font-bold text-slate-900 mb-2 tracking-tight">
                        Livebook
                    </h1>
                    <p className="text-slate-500 text-lg">
                        Intelligent Legal Playbook Engine
                    </p>
                </div>

                <div className="space-y-4">
                    <button
                        onClick={() => signIn("business")}
                        className="w-full flex items-center gap-4 p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:border-siemens hover:shadow-md transition-all group text-left"
                    >
                        <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-siemens-pale flex items-center justify-center group-hover:bg-siemens transition-colors">
                            <i className="ri-briefcase-line text-xl text-siemens group-hover:text-white transition-colors"></i>
                        </div>
                        <div>
                            <div className="font-semibold text-slate-900 text-lg">
                                Sign in as Business User
                            </div>
                            <div className="text-slate-500 text-sm">
                                Access the AI chatbot and playbook queries
                            </div>
                        </div>
                        <i className="ri-arrow-right-line ml-auto text-slate-400 group-hover:text-siemens transition-colors"></i>
                    </button>

                    <button
                        onClick={() => signIn("lawyer")}
                        className="w-full flex items-center gap-4 p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:border-siemens hover:shadow-md transition-all group text-left"
                    >
                        <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-siemens-pale flex items-center justify-center group-hover:bg-siemens transition-colors">
                            <i className="ri-scales-line text-xl text-siemens group-hover:text-white transition-colors"></i>
                        </div>
                        <div>
                            <div className="font-semibold text-slate-900 text-lg">
                                Sign in as Legal Counsel
                            </div>
                            <div className="text-slate-500 text-sm">
                                Review and approve playbook rule updates
                            </div>
                        </div>
                        <i className="ri-arrow-right-line ml-auto text-slate-400 group-hover:text-siemens transition-colors"></i>
                    </button>
                </div>

                <div className="mt-8 text-center">
                    <p className="text-xs text-slate-400">
                        Siemens Internal Tool — Authorized Personnel Only
                    </p>
                </div>
            </div>
        </div>
    );
}
