import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCRM } from '@/context/hooks'; // Assuming addRemark will be added to context
import { useToast } from "@/hooks/use-toast";

interface AddRemarkFormProps {
    entityType: 'lead' | 'customer';
    entityId: string | number;
    onRemarkAdded: () => void; // Callback after successful addition
    onCancel: () => void; // Callback to close the form/dialog
}

const remarkTypes = ['general', 'call', 'meeting', 'personal', 'follow_up', 'email', 'whatsapp', 'other'] as const;
type RemarkType = typeof remarkTypes[number];

const formSchema = z.object({
    remarkText: z.string().min(1, { message: "Remark cannot be empty." }).max(1000, { message: "Remark too long." }),
    remarkType: z.enum(remarkTypes, { required_error: "Please select a remark type." }),
});

type FormValues = z.infer<typeof formSchema>;

const remarkTypeLabels: Record<RemarkType, string> = {
    general: 'General',
    call: 'Call',
    meeting: 'Meeting',
    personal: 'Personal',
    follow_up: 'Follow-up',
    email: 'Email',
    whatsapp: 'WhatsApp',
    other: 'Other',
};

export function AddRemarkForm({ entityType, entityId, onRemarkAdded, onCancel }: AddRemarkFormProps) {
    const { addRemark } = useCRM(); // Get addRemark from context
    const { toast } = useToast();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            remarkText: "",
            remarkType: "general",
        },
    });

    // --- Draft persistence (sessionStorage) ---
    useEffect(() => {
        const draftKey = `remarkFormDraft:${entityType}:${entityId}`;

        // Restore draft on mount
        try {
            const raw = sessionStorage.getItem(draftKey);
            if (raw) {
                const draft = JSON.parse(raw) as Partial<FormValues>;
                if (draft && typeof draft.remarkText === 'string' && draft.remarkText.length > 0) {
                    form.reset({ 
                        remarkText: draft.remarkText,
                        remarkType: draft.remarkType || "general"
                    });
                    toast({ description: 'Draft restored.' });
                }
            }
        } catch {}

        // Subscribe to form changes and persist
        const subscription = form.watch((value) => {
            try {
                const minimal = { 
                    remarkText: value.remarkText || '',
                    remarkType: value.remarkType || 'general'
                } as FormValues;
                sessionStorage.setItem(draftKey, JSON.stringify(minimal));
            } catch {}
        });

        return () => subscription.unsubscribe();
    }, [entityType, entityId, form, toast]);

    const onSubmit = async (data: FormValues) => {
        setIsSubmitting(true);
        try {
            console.log("AddRemarkForm: Submitting with data:", data);
            await addRemark(entityType, entityId, data.remarkText, data.remarkType);
            toast({ title: "Remark Added", description: "The remark has been saved." });
            form.reset();
            // Clear draft on successful submit
            try { sessionStorage.removeItem(`remarkFormDraft:${entityType}:${entityId}`); } catch {}
            onRemarkAdded(); // Call the success callback
        } catch (error) {
            console.error("Failed to add remark:", error);
            toast({
                title: "Error",
                description: "Could not save the remark. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="remarkType"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Remark Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a remark type" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {remarkTypes.map((type) => (
                                        <SelectItem key={type} value={type}>
                                            {remarkTypeLabels[type]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="remarkText"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Remark</FormLabel>
                            <FormControl>
                                <Textarea
                                    placeholder={`Add a note about this ${entityType}...`}
                                    rows={4}
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <div className="flex justify-end space-x-2">
                    <Button variant="outline" type="button" onClick={() => { try { sessionStorage.removeItem(`remarkFormDraft:${entityType}:${entityId}`); } catch {}; onCancel(); }} disabled={isSubmitting}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Saving..." : "Save Remark"}
                    </Button>
                </div>
            </form>
        </Form>
    );
} 