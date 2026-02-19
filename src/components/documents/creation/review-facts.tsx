'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreationStore, type FactItem } from '@/lib/stores/creation-store';

const dataTypes = ['text', 'number', 'date', 'boolean', 'currency', 'percentage'];

export function ReviewFacts() {
  const { facts, addFact, updateFact, removeFact } = useCreationStore();

  function handleAdd() {
    addFact({
      id: crypto.randomUUID(),
      key: '',
      value: '',
      data_type: 'text',
      confidence: 1,
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Document Facts</h2>
          <p className="text-sm text-muted-foreground">
            Key facts that will be available to every section during generation.
            These ensure consistency across the document.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleAdd}
          className="min-h-[48px]"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Fact
        </Button>
      </div>

      {facts.length > 0 ? (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>Value</TableHead>
                <TableHead className="w-[120px]">Type</TableHead>
                <TableHead className="w-[60px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {facts.map((fact, index) => (
                <TableRow key={fact.id}>
                  <TableCell>
                    <Input
                      value={fact.key}
                      onChange={(e) =>
                        updateFact(index, { ...fact, key: e.target.value })
                      }
                      placeholder="e.g., company_name"
                      className="min-h-[40px]"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      value={fact.value}
                      onChange={(e) =>
                        updateFact(index, { ...fact, value: e.target.value })
                      }
                      placeholder="e.g., Acme Corp"
                      className="min-h-[40px]"
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={fact.data_type}
                      onValueChange={(v) =>
                        updateFact(index, { ...fact, data_type: v })
                      }
                    >
                      <SelectTrigger className="min-h-[40px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {dataTypes.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFact(index)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No facts yet. Facts will be extracted from your context and Q&A
            answers during planning, or you can add them manually.
          </p>
        </div>
      )}
    </div>
  );
}
